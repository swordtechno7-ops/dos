--!strict
-- Minimal signal. Handlers run in their own thread so one error cannot stop the others.
local Signal = {}
Signal.__index = Signal

export type Signal = {
	connect: (self: Signal, handler: (...any) -> ()) -> () -> (),
	fire: (self: Signal, ...any) -> (),
}

function Signal.new(): Signal
	return setmetatable({ handlers = {} }, Signal) :: any
end

-- Returns a disconnect function.
function Signal.connect(self: any, handler: (...any) -> ()): () -> ()
	local entry = { fn = handler }
	table.insert(self.handlers, entry)
	return function()
		local index = table.find(self.handlers, entry)
		if index then
			table.remove(self.handlers, index)
		end
	end
end

function Signal.fire(self: any, ...: any)
	for _, entry in table.clone(self.handlers) do
		task.spawn(entry.fn, ...)
	end
end

return Signal
