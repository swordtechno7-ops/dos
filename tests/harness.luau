-- Runs the real game scripts outside Roblox. Provides a small DataModel, a virtual clock and mock
-- services, loads the tree described by default.project.json and lets tests act as players.
-- Requires Lune (https://lune-org.github.io/docs). Not part of the game.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")

local Harness = {}

-- Virtual time ----------------------------------------------------------------------------------

local clock, epoch = 0, 1_750_000_000
local queue = {}
local sequence = 0
Harness.errors = {}
Harness.warnings = {}

local function run(thread, ...)
	local ok, message = coroutine.resume(thread, ...)
	if not ok then
		table.insert(Harness.errors, tostring(message) .. "\n" .. debug.traceback(thread))
	end
end

local function schedule(at, thread, ...)
	sequence += 1
	table.insert(queue, { at = at, order = sequence, thread = thread, args = table.pack(...) })
end

local task = {}
function task.wait(seconds)
	local started = clock
	schedule(clock + math.max(seconds or 0, 1 / 60), coroutine.running())
	coroutine.yield()
	return clock - started
end
function task.spawn(fn, ...)
	local thread = if type(fn) == "thread" then fn else coroutine.create(fn)
	run(thread, ...)
	return thread
end
function task.defer(fn, ...)
	local thread = coroutine.create(fn)
	schedule(clock, thread, ...)
	return thread
end
function task.delay(seconds, fn, ...)
	local thread = coroutine.create(fn)
	schedule(clock + seconds, thread, ...)
	return thread
end
function task.cancel(thread)
	for index = #queue, 1, -1 do
		if queue[index].thread == thread then
			table.remove(queue, index)
		end
	end
end
Harness.task = task

-- Signals and instances ---------------------------------------------------------------------------

local function newSignal()
	local signal = { handlers = {} }
	function signal.Connect(_, fn)
		local connection = { fn = fn, Connected = true }
		function connection.Disconnect()
			connection.Connected = false
			local index = table.find(signal.handlers, connection)
			if index then
				table.remove(signal.handlers, index)
			end
		end
		table.insert(signal.handlers, connection)
		return connection
	end
	function signal.Once(self, fn)
		local connection
		connection = self:Connect(function(...)
			connection:Disconnect()
			fn(...)
		end)
		return connection
	end
	function signal.Wait()
		local thread = coroutine.running()
		signal:Once(function(...)
			run(thread, ...)
		end)
		return coroutine.yield()
	end
	function signal.fire(_, ...)
		for _, connection in table.clone(signal.handlers) do
			task.spawn(connection.fn, ...)
		end
	end
	return signal
end
Harness.newSignal = newSignal

local PARENT_CLASS = {
	Part = "BasePart", WedgePart = "BasePart", CornerWedgePart = "BasePart", MeshPart = "BasePart", SpawnLocation = "BasePart",
	Seat = "BasePart", VehicleSeat = "BasePart", Terrain = "BasePart", BasePart = "PVInstance", Model = "PVInstance", Workspace = "PVInstance",
	Frame = "GuiObject", TextLabel = "GuiObject", TextButton = "GuiButton", ImageLabel = "GuiObject", ImageButton = "GuiButton", ScrollingFrame = "GuiObject",
	TextBox = "GuiObject", ViewportFrame = "GuiObject", CanvasGroup = "GuiObject", GuiButton = "GuiObject", GuiObject = "GuiBase2d",
	ScreenGui = "LayerCollector", BillboardGui = "LayerCollector", SurfaceGui = "LayerCollector", LayerCollector = "GuiBase2d",
	SpotLight = "Light", PointLight = "Light", LinearVelocity = "Constraint", AlignOrientation = "Constraint",
}
local V3, C3, U2 = roblox.Vector3, roblox.Color3, roblox.UDim2
-- Lune's CFrame.lookAt faces +Z; Roblox faces -Z.
local CF = setmetatable({
	lookAt = function(from, to, up)
		local back = (from - to).Unit
		local right = (up or V3.new(0, 1, 0)):Cross(back)
		right = if right.Magnitude < 1e-4 then V3.new(1, 0, 0) else right.Unit
		return roblox.CFrame.fromMatrix(from, right, back:Cross(right), back)
	end,
}, { __index = roblox.CFrame })
Harness.CFrame = CF
local DEFAULTS = {
	BasePart = function()
		return { Size = V3.new(4, 1.2, 2), CFrame = CF.new(), Color = C3.new(0.6, 0.6, 0.6), Transparency = 0, Anchored = false, CanCollide = true, AssemblyLinearVelocity = V3.new(), Material = roblox.Enum.Material.Plastic, Massless = false }
	end,
	GuiObject = function()
		return { Position = U2.new(), Size = U2.new(), AnchorPoint = roblox.Vector2.new(), Visible = true, BackgroundTransparency = 0, BackgroundColor3 = C3.new(0.64, 0.64, 0.64), LayoutOrder = 0, ZIndex = 1, Rotation = 0, AbsoluteSize = roblox.Vector2.new(400, 300), AbsolutePosition = roblox.Vector2.new(), CanvasPosition = roblox.Vector2.new(), Text = "", TextTransparency = 0, ImageTransparency = 0 }
	end,
	Humanoid = function()
		return { Health = 100, MaxHealth = 100, Sit = false, PlatformStand = false, MoveDirection = V3.new(), RigType = roblox.Enum.HumanoidRigType.R15 }
	end,
	LayerCollector = function()
		return { Enabled = true }
	end,
	Attachment = function()
		return { CFrame = CF.new() }
	end,
	Light = function()
		return { Enabled = true }
	end,
	Beam = function()
		return { Enabled = true }
	end,
	AnimationTrack = function()
		return { IsPlaying = false }
	end,
	UIScale = function()
		return { Scale = 1 }
	end,
	Camera = function()
		return { CFrame = CF.new(), FieldOfView = 70, ViewportSize = roblox.Vector2.new(1280, 720) }
	end,
	Lighting = function()
		return { ClockTime = 12 }
	end,
}

local methods = {}
local Instance = {}
local meta = {}
local SIGNALS = {}
for _, name in {
	"Triggered", "Destroying", "ChildAdded", "ChildRemoved", "DescendantAdded", "AncestryChanged", "Changed", "Activated", "MouseEnter", "MouseLeave",
	"MouseButton1Down", "MouseButton1Up", "InputBegan", "InputEnded", "InputChanged", "Died", "StateChanged", "Seated", "PlayerAdded", "PlayerRemoving",
	"CharacterAdded", "CharacterRemoving", "OnClientEvent", "OnServerEvent", "Heartbeat", "RenderStepped", "PreRender", "PreSimulation", "Stepped",
	"PromptGamePassPurchaseFinished", "PromptProductPurchaseFinished", "FocusLost", "Focused", "Completed", "JumpRequest", "LastInputTypeChanged", "TouchTap", "PromptShown", "PromptHidden",
} do
	SIGNALS[name] = true
end

function meta.__index(self, key)
	local data = rawget(self, "_")
	if methods[key] then
		return methods[key]
	end
	if key == "Parent" then
		return data.parent
	elseif key == "Name" then
		return data.name
	elseif key == "ClassName" then
		return data.class
	elseif key == "Position" and data.props.CFrame ~= nil then
		return data.props.CFrame.Position
	elseif key == "Rotation" and data.props.CFrame ~= nil then
		return data.props.CFrame
	end
	if SIGNALS[key] then
		data.signals[key] = data.signals[key] or newSignal()
		return data.signals[key]
	end
	local value = data.props[key]
	if value ~= nil then
		return value
	end
	return methods.FindFirstChild(self, key)
end

function meta.__newindex(self, key, value)
	local data = rawget(self, "_")
	if data.destroyed and key == "Parent" and value ~= nil then
		error("The Parent property of " .. data.name .. " is locked", 2)
	end
	if key == "Parent" then
		local old = data.parent
		if old == value then
			return
		end
		if old then
			local siblings = rawget(old, "_").children
			local index = table.find(siblings, self)
			if index then
				table.remove(siblings, index)
			end
		end
		data.parent = value
		if value then
			table.insert(rawget(value, "_").children, self)
			local signals = rawget(value, "_").signals
			if signals.ChildAdded then
				signals.ChildAdded:fire(self)
			end
		end
	elseif key == "Name" then
		data.name = value
	elseif key == "Position" and data.props.CFrame ~= nil then
		data.props.CFrame = CF.new(value)
	else
		if data.props[key] ~= value then
			data.props[key] = value
			local changed = data.propSignals[key]
			if changed then
				changed:fire()
			end
		end
	end
end
function meta.__tostring(self)
	return rawget(self, "_").name
end

function Instance.new(class, parent)
	local props = {}
	local current = class
	while current do
		if DEFAULTS[current] then
			for key, value in DEFAULTS[current]() do
				props[key] = value
			end
		end
		current = PARENT_CLASS[current]
	end
	local object = setmetatable({ _ = { class = class, name = class, props = props, children = {}, signals = {}, propSignals = {}, attributes = {}, attributeSignals = {}, destroyed = false } }, meta)
	if parent then
		object.Parent = parent
	end
	return object
end
Harness.Instance = Instance

local function data(self)
	return rawget(self, "_")
end
function methods.GetChildren(self)
	return table.clone(data(self).children)
end
function methods.GetDescendants(self)
	local list = {}
	local function walk(object)
		for _, child in data(object).children do
			table.insert(list, child)
			walk(child)
		end
	end
	walk(self)
	return list
end
function methods.FindFirstChild(self, name, recursive)
	for _, child in data(self).children do
		if data(child).name == name then
			return child
		end
	end
	if recursive then
		for _, child in methods.GetDescendants(self) do
			if data(child).name == name then
				return child
			end
		end
	end
	return nil
end
function methods.WaitForChild(self, name, timeout)
	local deadline = clock + (timeout or 10)
	while true do
		local child = methods.FindFirstChild(self, name)
		if child or clock >= deadline then
			if not child and not timeout then
				error("Infinite yield possible on " .. data(self).name .. ":WaitForChild(" .. name .. ")")
			end
			return child
		end
		task.wait(0.05)
	end
end
function methods.IsA(self, class)
	local current = data(self).class
	while current do
		if current == class then
			return true
		end
		current = PARENT_CLASS[current]
	end
	return class == "Instance"
end
function methods.FindFirstChildOfClass(self, class)
	for _, child in data(self).children do
		if data(child).class == class then
			return child
		end
	end
	return nil
end
function methods.FindFirstChildWhichIsA(self, class, recursive)
	for _, child in if recursive then methods.GetDescendants(self) else data(self).children do
		if methods.IsA(child, class) then
			return child
		end
	end
	return nil
end
function methods.FindFirstAncestorOfClass(self, class)
	local current = data(self).parent
	while current do
		if data(current).class == class then
			return current
		end
		current = data(current).parent
	end
	return nil
end
function methods.IsDescendantOf(self, other)
	local current = data(self).parent
	while current do
		if current == other then
			return true
		end
		current = data(current).parent
	end
	return false
end
function methods.Destroy(self)
	local signals = data(self).signals
	if signals and signals.Destroying then
		signals.Destroying:fire()
	end
	for _, child in table.clone(data(self).children) do
		methods.Destroy(child)
	end
	self.Parent = nil
	data(self).destroyed = true
end
function methods.ClearAllChildren(self)
	for _, child in table.clone(data(self).children) do
		methods.Destroy(child)
	end
end
function methods.Clone(self)
	local copy = Instance.new(data(self).class)
	data(copy).name = data(self).name
	data(copy).props = table.clone(data(self).props)
	data(copy).attributes = table.clone(data(self).attributes)
	for _, child in data(self).children do
		methods.Clone(child).Parent = copy
	end
	return copy
end
function methods.SetAttribute(self, key, value)
	local d = data(self)
	if d.attributes[key] ~= value then
		d.attributes[key] = value
		if d.attributeSignals[key] then
			d.attributeSignals[key]:fire()
		end
	end
end
function methods.GetAttribute(self, key)
	return data(self).attributes[key]
end
function methods.GetAttributeChangedSignal(self, key)
	local d = data(self)
	d.attributeSignals[key] = d.attributeSignals[key] or newSignal()
	return d.attributeSignals[key]
end
function methods.GetPropertyChangedSignal(self, key)
	local d = data(self)
	d.propSignals[key] = d.propSignals[key] or newSignal()
	return d.propSignals[key]
end
function methods.GetPivot(self)
	if methods.IsA(self, "BasePart") then
		return self.CFrame
	end
	local primary = data(self).props.PrimaryPart or methods.FindFirstChildWhichIsA(self, "BasePart", true)
	return if primary then primary.CFrame else CF.new()
end
function methods.PivotTo(self, target)
	if methods.IsA(self, "BasePart") then
		self.CFrame = target
		return
	end
	local inverse = methods.GetPivot(self):Inverse()
	for _, child in methods.GetDescendants(self) do
		if methods.IsA(child, "BasePart") then
			child.CFrame = target * (inverse * child.CFrame)
		end
	end
end
function methods.GetExtentsSize()
	return V3.new(5, 5, 5)
end
function methods.GetBoundingBox(self)
	return methods.GetPivot(self), V3.new(5, 5, 5)
end
-- Physics, animation and rendering calls that have no effect here
for _, name in { "SetNetworkOwner", "Play", "Stop", "ChangeState", "SetStateEnabled", "PromptGamePassPurchase", "PromptProductPurchase", "SetMaterialColor", "Emit", "RequestStreamAroundAsync", "SetCoreGuiEnabled", "SetCore", "PreloadAsync", "BindActionAtPriority", "BindAction", "UnbindAction", "SetTitle", "SetImage", "SetPosition", "CaptureFocus", "BulkMoveTo", "Cancel", "PlayLocalSound" } do
	methods[name] = function() end
end
function methods.CanSetNetworkOwnership()
	return true
end
function methods.LoadAnimation()
	local track = Instance.new("AnimationTrack")
	return track
end
function methods.TakeDamage(self, amount)
	if self.Health > 0 then
		self.Health = math.max(0, self.Health - amount)
		if self.Health <= 0 then
			self.Died:fire()
		end
	end
end
function methods.Sit(self, humanoid)
	self.Occupant = humanoid
	humanoid.SeatPart = self
	humanoid.Sit = true
	local weld = Instance.new("Weld")
	weld.Name = "SeatWeld"
	weld.Parent = self
	local seat = self
	data(weld).onDestroy = true
	local original = methods.Destroy
	rawset(weld, "Destroy", function(w)
		seat.Occupant = nil
		humanoid.SeatPart = nil
		original(w)
	end)
end

-- Deterministic Random (LCG), so test runs are repeatable.
local Random = {}
Random.__index = Random
local nextSeed = 1
function Random.new(seed)
	if not seed then
		nextSeed += 7919
		seed = nextSeed
	end
	return setmetatable({ state = (math.floor(seed) * 2654435 + 12345) % 2147483647 }, Random)
end
function Random:NextNumber(low, high)
	for _ = 1, 2 do
		self.state = (self.state * 48271) % 2147483647
	end
	local value = self.state / 2147483647
	return if low then low + (high - low) * value else value
end
function Random:NextInteger(low, high)
	return math.min(high, low + math.floor(self:NextNumber() * (high - low + 1)))
end

-- Services --------------------------------------------------------------------------------------

-- The source tree, read once: { kind = "dir", entries = {{name, node}} } or { kind = "file", text = ... }.
-- Lune can spin forever if several processes read files at the same moment, so all reading happens in the
-- first instant of a run (see tests/run-parallel.sh, which staggers its processes for the same reason).
local function snapshot(path)
	if fs.metadata(path).kind ~= "dir" then
		return { kind = "file", text = fs.readFile(path) }
	end
	local node = { kind = "dir", entries = {} }
	for _, entry in fs.readDir(path) do
		table.insert(node.entries, { name = entry, node = snapshot(path .. "/" .. entry) })
	end
	return node
end
local project = serde.decode("json", fs.readFile("default.project.json"))
local tree = {}
for _, path in { project.tree.ReplicatedStorage.Abyssal["$path"], project.tree.ServerScriptService.AbyssalServer["$path"], project.tree.StarterPlayer.StarterPlayerScripts.AbyssalClient["$path"] } do
	tree[path] = snapshot(path)
end
-- What the publishing kit says is on sale, for comparison with the game's own lists.
local kit = { slots = serde.decode("json", fs.readFile("src/shared/ShopIds.model.json")).attributes, shop = {}, icons = {} }
if fs.isFile("publish/shop.json") then
	kit.shop = serde.decode("json", fs.readFile("publish/shop.json"))
end
for _, name in fs.readDir("publish/icons") do
	kit.icons[name] = true
end
Harness.kit = kit

function Harness.new(options)
	options = options or {}
	local world = { store = options.store or {}, storeFailures = 0, passes = {}, sent = {}, sharedStore = options.store, clientHandlers = {} }
	local game = Instance.new("DataModel")
	local services = {}
	local function service(name, class)
		local object = Instance.new(class or name)
		data(object).name = name
		object.Parent = game
		services[name] = object
		return object
	end
	local workspace = service("Workspace")
	local Players = service("Players")
	local ReplicatedStorage = service("ReplicatedStorage")
	local ServerScriptService = service("ServerScriptService")
	service("Lighting")
	service("TextChatService")
	service("SoundService")
	service("StarterGui")
	service("Debris")
	service("HttpService")
	service("ContentProvider")
	service("ContextActionService")
	service("ProximityPromptService")
	local MarketplaceService = service("MarketplaceService")
	local terrain = Instance.new("Terrain", workspace)
	world.terrainChunks = 0
	rawset(terrain, "WriteVoxels", function(_, region, resolution, materials, occupancy)
		assert(#materials * resolution == region.Size.X and #materials[1] * resolution == region.Size.Y, "Voxel arrays do not match the region")
		assert(#occupancy == #materials)
		world.terrainChunks += 1
	end)
	local camera = Instance.new("Camera", workspace)
	workspace.CurrentCamera = camera
	rawset(workspace, "GetServerTimeNow", function()
		return clock + epoch
	end)
	rawset(workspace, "Raycast", function()
		return nil
	end)
	rawset(services.HttpService, "GenerateGUID", function()
		sequence += 1
		return "server-" .. sequence
	end)
	game.JobId = options.jobId or ""
	rawset(game, "BindToClose", function(_, fn)
		world.onClose = fn
	end)

	rawset(Players, "GetPlayers", function()
		local list = {}
		for _, child in data(Players).children do
			if data(child).class == "Player" then
				table.insert(list, child)
			end
		end
		return list
	end)
	rawset(Players, "GetPlayerByUserId", function(_, userId)
		for _, player in Players:GetPlayers() do
			if player.UserId == userId then
				return player
			end
		end
		return nil
	end)

	local function deepCopy(value)
		if type(value) ~= "table" then
			-- DataStores only hold JSON values.
			assert(value == nil or type(value) == "string" or type(value) == "number" or type(value) == "boolean", "Cannot store a " .. type(value))
			return value
		end
		local copy = {}
		for key, item in value do
			assert(type(key) == "string" or (type(key) == "number" and key % 1 == 0 and key >= 1 and key <= #value), "Unstorable table key " .. tostring(key))
			copy[key] = deepCopy(item)
		end
		return copy
	end
	local dataStores = service("DataStoreService")
	rawset(dataStores, "GetDataStore", function()
		return {
			GetAsync = function(_, key)
				return deepCopy(world.store[key])
			end,
			UpdateAsync = function(_, key, transform)
				task.wait(0.05)
				if world.storeFailures > 0 then
					world.storeFailures -= 1
					error("502: API Services rejected request")
				end
				local result = transform(deepCopy(world.store[key]))
				if result ~= nil then
					world.store[key] = deepCopy(result)
				end
				return result
			end,
		}
	end)
	rawset(MarketplaceService, "UserOwnsGamePassAsync", function(_, userId, passId)
		return world.passes[userId .. ":" .. passId] == true
	end)
	world.products = options.products or {} -- pages of { Name, ProductId }
	rawset(MarketplaceService, "GetDeveloperProductsAsync", function()
		if world.productsOffline then
			error("offline")
		end
		local index = 1
		local pages = { IsFinished = #world.products <= 1 }
		function pages:GetCurrentPage()
			return world.products[index] or {}
		end
		function pages:AdvanceToNextPageAsync()
			assert(not pages.IsFinished, "No more pages")
			index += 1
			pages.IsFinished = index >= #world.products
		end
		return pages
	end)
	world.prompts = {}
	rawset(MarketplaceService, "PromptProductPurchase", function(_, player, id)
		table.insert(world.prompts, { player = player, id = id })
	end)
	rawset(MarketplaceService, "PromptGamePassPurchase", function(_, player, id)
		table.insert(world.prompts, { player = player, id = id })
	end)
	rawset(MarketplaceService, "GetProductInfoAsync", function()
		error("offline")
	end)

	local Heartbeat = newSignal()
	local function runService(isServer)
		local object = Instance.new("RunService")
		rawset(object, "IsServer", function() return isServer end)
		rawset(object, "IsClient", function() return not isServer end)
		rawset(object, "IsStudio", function() return options.studio == true end)
		rawset(object, "IsRunning", function() return true end)
		data(object).signals.Heartbeat = Heartbeat
		data(object).signals.RenderStepped = Heartbeat
		data(object).signals.PreRender = Heartbeat
		rawset(object, "BindToRenderStep", function(_, _name, _priority, fn)
			Heartbeat:Connect(fn)
		end)
		rawset(object, "UnbindFromRenderStep", function() end)
		return object
	end
	local extra = options.clientServices or {}

	-- Remotes
	function methods.FireClient(self, player, ...)
		table.insert(world.sent, { player = player, name = data(self).name, args = table.pack(...) })
		if world.localPlayer == player then
			self.OnClientEvent:fire(...)
		end
	end
	function methods.FireAllClients(self, ...)
		table.insert(world.sent, { name = data(self).name, args = table.pack(...) })
		if world.localPlayer then
			self.OnClientEvent:fire(...)
		end
	end
	function methods.InvokeServer(self, ...)
		return self.OnServerInvoke(world.localPlayer, ...)
	end

	-- Script loading
	local sources = {}
	local function mount(path, parent, name, node)
		node = node or tree[path]
		if node.kind == "dir" then
			local object
			for _, entry in node.entries do
				if entry.name == "init.luau" then
					object = Instance.new("ModuleScript")
					sources[object] = { path = path .. "/init.luau", text = entry.node.text }
				end
			end
			object = object or Instance.new("Folder")
			data(object).name = name
			object.Parent = parent
			for _, entry in node.entries do
				if entry.name ~= "init.luau" then
					mount(path .. "/" .. entry.name, object, entry.name, entry.node)
				end
			end
		elseif name:match("%.luau$") then
			local class, clean = "ModuleScript", name:gsub("%.luau$", "")
			if clean:match("%.server$") then
				class, clean = "Script", clean:gsub("%.server$", "")
			elseif clean:match("%.client$") then
				class, clean = "LocalScript", clean:gsub("%.client$", "")
			end
			local object = Instance.new(class)
			data(object).name = clean
			sources[object] = { path = path, text = node.text }
			object.Parent = parent
		end
	end
	mount(project.tree.ReplicatedStorage.Abyssal["$path"], ReplicatedStorage, "Abyssal")
	mount(project.tree.ServerScriptService.AbyssalServer["$path"], ServerScriptService, "AbyssalServer")

	local function environment(isServer)
		local run = runService(isServer)
		local proxy = setmetatable({}, {
			__index = function(_, key)
				if key == "GetService" then
					return function(_, name)
						if name == "RunService" then
							return run
						end
						if not services[name] then
							services[name] = extra[name] or Instance.new(name)
							data(services[name]).name = name
						end
						return services[name]
					end
				end
				return game[key]
			end,
		})
		local cache = {}
		local globals = {}
		local env = {}
		local function load(object)
			local source = sources[object]
			assert(source, "Not a script: " .. tostring(object))
			local scope = setmetatable({ script = object }, { __index = env })
			return luau.load(source.text, { debugName = source.path, environment = scope, injectGlobals = false, codegenEnabled = true })
		end
		function globals.require(object)
			local entry = cache[object]
			if entry == "loading" then
				error("Cyclic require of " .. object.Name)
			elseif entry then
				return entry.value
			end
			cache[object] = "loading"
			local value = load(object)()
			assert(value ~= nil, object.Name .. " did not return a value")
			cache[object] = { value = value }
			return value
		end
		globals.game, globals.workspace, globals.task, globals.Instance = proxy, workspace, task, Instance
		globals.Random, globals.CFrame = Random, CF
		globals.os = setmetatable({
			clock = function() return clock end,
			time = function() return math.floor(epoch + clock) end,
		}, { __index = os })
		globals.typeof = function(value)
			if type(value) == "table" and getmetatable(value) == meta then
				return "Instance"
			end
			return typeof(value)
		end
		globals.warn = function(...)
			table.insert(Harness.warnings, table.concat({ ... }, " "))
		end
		globals.print = function() end
		globals.UserSettings = function()
			return { GameSettings = {} }
		end
		globals._G = {}
		-- Datatypes Lune does not ship, as inert records.
		globals.RaycastParams = { new = function() return {} end }
		globals.OverlapParams = { new = function() return {} end }
		globals.TweenInfo = { new = function(...) return { ... } end }
		for _, name in { "math", "table", "string", "coroutine", "debug", "utf8", "bit32", "buffer", "vector", "pcall", "xpcall", "error", "assert", "type", "tostring", "tonumber", "select", "next", "pairs", "ipairs", "unpack", "setmetatable", "getmetatable", "rawget", "rawset", "rawequal", "rawlen", "newproxy" } do
			globals[name] = (getfenv() :: any)[name]
		end
		for key, value in roblox do
			if globals[key] == nil then
				globals[key] = value
			end
		end
		setmetatable(env, { __index = function(_, key)
			local value = globals[key]
			if value == nil then
				error("Unknown global " .. key, 2)
			end
			return value
		end })
		return { load = load, require = globals.require, globals = globals }
	end

	world.game, world.services, world.workspace, world.camera = game, services, workspace, camera
	world.server = environment(true)
	world.mount, world.environment = mount, environment
	world.heartbeat = Heartbeat

	function world.start()
		task.spawn(world.server.load(ServerScriptService.AbyssalServer.Main))
	end

	-- Runs virtual time forward.
	function world.advance(seconds)
		local target = clock + seconds
		while clock < target do
			local nextFrame = math.min(target, clock + 1 / 20)
			while true do
				local best
				for index, entry in queue do
					if entry.at <= nextFrame and (not best or entry.at < queue[best].at or (entry.at == queue[best].at and entry.order < queue[best].order)) then
						best = index
					end
				end
				if not best then
					break
				end
				local entry = table.remove(queue, best)
				clock = math.max(clock, entry.at)
				run(entry.thread, table.unpack(entry.args, 1, entry.args.n))
			end
			local delta = nextFrame - clock
			clock = nextFrame
			Heartbeat:fire(math.max(delta, 1 / 20))
		end
	end

	function world.character(player)
		local character = Instance.new("Model")
		data(character).name = player.Name
		for _, limb in { "HumanoidRootPart", "Head", "UpperTorso", "LowerTorso", "RightHand", "LeftHand", "LeftFoot", "RightFoot" } do
			local part = Instance.new("Part")
			part.Name = limb
			part.Size = if limb == "HumanoidRootPart" or limb == "UpperTorso" then V3.new(2, 2, 1) else V3.new(1.2, 1.2, 1.2)
			part.Parent = character
		end
		local humanoid = Instance.new("Humanoid", character)
		Instance.new("Animator", humanoid)
		character.PrimaryPart = character.HumanoidRootPart
		return character
	end

	function world.join(userId, name)
		local player = Instance.new("Player")
		data(player).name = name or ("Diver" .. userId)
		player.UserId = userId
		player.DisplayName = data(player).name
		rawset(player, "Kick", function(_, reason)
			player.kicked = reason
			world.leave(player)
		end)
		rawset(player, "LoadCharacterAsync", function()
			if player.Character then
				player.Character:Destroy()
			end
			local character = world.character(player)
			player.Character = character
			character.Parent = workspace
			player.CharacterAdded:fire(character)
		end)
		Instance.new("PlayerGui", player)
		player.Parent = Players
		Players.PlayerAdded:fire(player)
		return player
	end
	function world.leave(player)
		if player.Parent then
			Players.PlayerRemoving:fire(player)
			player.Parent = nil
		end
	end

	-- Runs the real client for `player` against the running server.
	function world.client(player)
		world.localPlayer = player
		Players.LocalPlayer = player
		local scripts = Instance.new("PlayerScripts", player)
		mount(project.tree.StarterPlayer.StarterPlayerScripts.AbyssalClient["$path"], scripts, "AbyssalClient")
		local input = Instance.new("UserInputService")
		input.TouchEnabled, input.KeyboardEnabled = options.touch == true, options.touch ~= true
		world.keys = {}
		rawset(input, "IsKeyDown", function(_, key) return world.keys[key.Name] == true end)
		rawset(input, "IsGamepadButtonDown", function() return false end)
		rawset(input, "GetFocusedTextBox", function() return nil end)
		services.UserInputService = input
		local tweens = Instance.new("TweenService")
		rawset(tweens, "Create", function(_, object, _info, goal)
			return { Play = function()
				for key, value in goal do
					object[key] = value
				end
			end }
		end)
		services.TweenService = tweens
		local moves = Instance.new("ModuleScript")
		data(moves).name = "PlayerModule"
		sources[moves] = { path = "PlayerModule", text = "return { GetControls = function() return { GetMoveVector = function() return _G.move or Vector3.zero end } end }" }
		moves.Parent = scripts
		world.view = environment(false)
		task.spawn(world.view.load(scripts.AbyssalClient.Main))
		world.advance(2)
		return player.PlayerGui
	end
	function world.controller(name)
		return world.view.require(world.localPlayer.PlayerScripts.AbyssalClient.Controllers[name])
	end
	function world.interface(name)
		return world.view.require(world.localPlayer.PlayerScripts.AbyssalClient.UI[name])
	end
	function world.press(key)
		services.UserInputService.InputBegan:fire({ KeyCode = roblox.Enum.KeyCode[key], UserInputType = roblox.Enum.UserInputType.Keyboard }, false)
		world.advance(0.3)
	end

	-- Calls a request as `player`, exactly as a client (or an exploiter) could.
	function world.call(player, name, ...)
		local remote = ReplicatedStorage.Abyssal.AbyssalRemotes[name]
		local results
		local arguments = table.pack(...)
		task.spawn(function()
			results = table.pack(remote.OnServerInvoke(player, table.unpack(arguments, 1, arguments.n)))
		end)
		local waited = 0
		while not results and waited < 40 do
			world.advance(0.05)
			waited += 0.05
		end
		assert(results, name .. " never returned")
		return results[1], results[2]
	end
	function world.service(name)
		return world.server.require(ServerScriptService.AbyssalServer.Services[name])
	end
	function world.shared(...)
		local object = ReplicatedStorage.Abyssal
		for _, part in { ... } do
			object = object[part]
		end
		return world.server.require(object)
	end
	function world.teleport(player, position)
		world.service("PresenceService").teleport(player, CF.new(position))
	end
	return world
end

function Harness.reset()
	queue = {}
	Harness.errors, Harness.warnings = {}, {}
end

function Harness.now()
	return clock
end

Harness.Random = Random
return Harness
