--!strict
-- Builds every species from its database row: a body plan, a size and three colours.
-- Models face -Z (Roblox forward). `rig` describes how each part moves, so animation needs no assets.
local Shared = script.Parent.Parent
local Species = require(Shared.Config.Species)
local Make = require(script.Parent.Make)

export type Joint = {
	part: BasePart,
	rest: CFrame,
	kind: string?, -- sway (yaw), flap (roll), nod (pitch), pulse (scale along Y), spin
	pivot: Vector3?,
	amp: number,
	phase: number,
}
export type Built = { model: Model, rig: { Joint }, light: PointLight? }

local CreatureBuilder = {}

local V, A, N = Vector3.new, CFrame.Angles, CFrame.new
local NEON, GLASS = Enum.Material.Neon, Enum.Material.Glass

type Context = {
	s: number,
	c: { Color3 },
	glow: boolean,
	add: (shape: string, size: Vector3, cf: CFrame, color: number | Color3, motion: any?, look: any?) -> BasePart,
	eyes: (x: number, y: number, z: number, size: number) -> (),
}

local BLACK, WHITE = Color3.fromRGB(12, 12, 16), Color3.fromRGB(245, 245, 245)

-- Shared fish parts ---------------------------------------------------------------------------

local function sway(z: number, amp: number, phase: number): any
	return { kind = "sway", pivot = V(0, 0, z), amp = amp, phase = phase }
end

local function finnedTail(b: Context, z: number, height: number, length: number, amp: number)
	local motion = sway(z - length * 0.3, amp, 1.1)
	b.add("wedge", V(0.05, height * 0.55, length), N(0, height * 0.24, z + length * 0.3) * A(math.rad(-28), 0, 0) * A(0, math.pi, 0), 2, motion)
	b.add("wedge", V(0.05, height * 0.55, length), N(0, -height * 0.24, z + length * 0.3) * A(math.rad(28), 0, math.pi) * A(0, math.pi, 0), 2, motion)
end

local function sideFins(b: Context, x: number, y: number, z: number, length: number, amp: number)
	for _, side in { -1, 1 } do
		b.add("ball", V(length, 0.06, length * 0.5), N(side * (x + length * 0.4), y, z) * A(0, side * -0.5, side * -0.35), 2,
			{ kind = "flap", pivot = V(side * x, y, z), amp = amp * side, phase = 0 })
	end
end

local plans: { [string]: (Context) -> () } = {}

function plans.fish(b)
	b.add("ball", V(0.3, 0.46, 0.8), N(0, 0, -0.08), 1)
	b.add("ball", V(0.31, 0.3, 0.55), N(0, -0.06, -0.12), 3)
	b.add("ball", V(0.32, 0.47, 0.1), N(0, 0, -0.16), 2)
	b.add("ball", V(0.16, 0.24, 0.42), N(0, 0, 0.3), 1, sway(0.12, 0.25, 0.5))
	finnedTail(b, 0.45, 0.5, 0.26, 0.45)
	b.add("wedge", V(0.05, 0.2, 0.42), N(0, 0.27, 0) * A(0, math.pi, 0), 2)
	sideFins(b, 0.13, -0.05, -0.12, 0.24, 0.4)
	b.eyes(0.13, 0.07, -0.34, 0.08)
end

function plans.slender(b)
	b.add("ball", V(0.17, 0.22, 0.78), N(0, 0, -0.12), 1)
	b.add("ball", V(0.18, 0.12, 0.6), N(0, -0.04, -0.14), 3)
	b.add("ball", V(0.185, 0.05, 0.66), N(0, 0.03, -0.1), 2)
	b.add("ball", V(0.1, 0.14, 0.42), N(0, 0, 0.32), 1, sway(0.14, 0.22, 0.5))
	finnedTail(b, 0.5, 0.34, 0.2, 0.4)
	b.add("wedge", V(0.04, 0.12, 0.2), N(0, 0.14, 0.05) * A(0, math.pi, 0), 2)
	b.add("ball", V(0.07, 0.07, 0.16), N(0, -0.01, -0.5), 2)
	sideFins(b, 0.07, -0.03, -0.2, 0.15, 0.3)
	b.eyes(0.075, 0.03, -0.38, 0.055)
end

function plans.disc(b)
	b.add("ball", V(0.16, 0.78, 0.74), N(0, 0, 0), 1)
	b.add("ball", V(0.17, 0.72, 0.1), N(0, 0, -0.14), 2)
	b.add("ball", V(0.17, 0.62, 0.09), N(0, 0, 0.14), 3)
	b.add("wedge", V(0.05, 0.42, 0.4), N(0, 0.48, 0.18) * A(math.rad(-25), math.pi, 0), 2)
	b.add("wedge", V(0.05, 0.42, 0.4), N(0, -0.48, 0.18) * A(math.rad(25), math.pi, math.pi), 2)
	b.add("ball", V(0.06, 0.09, 0.22), N(0, -0.04, -0.42), 1)
	finnedTail(b, 0.42, 0.36, 0.18, 0.4)
	sideFins(b, 0.07, -0.03, -0.1, 0.18, 0.5)
	b.eyes(0.07, 0.08, -0.26, 0.08)
end

function plans.puffer(b)
	b.add("ball", V(0.62, 0.6, 0.72), N(0, 0, -0.05), 1)
	b.add("ball", V(0.56, 0.42, 0.66), N(0, -0.12, -0.05), 3)
	for i = 0, 6 do
		local angle = i / 7 * math.pi * 2
		b.add("ball", V(0.05, 0.05, 0.05) * (1 + i % 2), N(math.cos(angle) * 0.27, 0.1 + math.abs(math.sin(angle)) * 0.16, math.sin(angle) * 0.3 - 0.05), 2)
	end
	b.add("ball", V(0.16, 0.18, 0.28), N(0, 0, 0.36), 1, sway(0.25, 0.25, 0.4))
	finnedTail(b, 0.5, 0.28, 0.16, 0.5)
	b.add("ball", V(0.18, 0.1, 0.1), N(0, -0.04, -0.41), 2)
	sideFins(b, 0.28, 0, -0.05, 0.2, 0.7)
	b.eyes(0.2, 0.14, -0.3, 0.14)
end

function plans.lionfish(b)
	plans.fish(b)
	for i = -3, 3 do
		b.add("block", V(0.025, 0.5 - math.abs(i) * 0.05, 0.03), N(0, 0.4, i * 0.08) * A(i * 0.13, 0, 0), if i % 2 == 0 then 2 else 1)
	end
	for _, side in { -1, 1 } do
		for i = 0, 3 do
			b.add("block", V(0.5, 0.025, 0.07), N(side * 0.33, -0.04 - i * 0.07, -0.1 + i * 0.09) * A(0, side * -0.35 * i, side * (0.3 - i * 0.28)), if i % 2 == 0 then 2 else 3,
				{ kind = "flap", pivot = V(side * 0.12, -0.04, -0.1), amp = 0.12 * side, phase = i * 0.5 })
		end
	end
end

function plans.shark(b)
	b.add("ball", V(0.2, 0.22, 0.72), N(0, 0, -0.12), 1)
	b.add("ball", V(0.18, 0.14, 0.64), N(0, -0.05, -0.12), 3)
	b.add("ball", V(0.13, 0.1, 0.24), N(0, 0.01, -0.42), 1)
	b.add("ball", V(0.12, 0.13, 0.46), N(0, 0, 0.26), 1, sway(0.08, 0.18, 0.4))
	b.add("wedge", V(0.03, 0.2, 0.17), N(0, 0.17, -0.06) * A(0, math.pi, 0), 1)
	local tail = sway(0.3, 0.32, 0.9)
	b.add("wedge", V(0.03, 0.27, 0.15), N(0, 0.13, 0.5) * A(math.rad(-22), math.pi, 0), 1, tail)
	b.add("wedge", V(0.03, 0.15, 0.12), N(0, -0.07, 0.48) * A(math.rad(20), math.pi, math.pi), 1, tail)
	for _, side in { -1, 1 } do
		b.add("wedge", V(0.02, 0.27, 0.15), N(side * 0.2, -0.06, -0.14) * A(0, 0, side * -1.75) * A(0, math.pi, 0), 1,
			{ kind = "flap", pivot = V(side * 0.08, -0.04, -0.14), amp = 0.08 * side, phase = 0 })
		b.add("block", V(0.005, 0.07, 0.012), N(side * 0.095, 0.01, -0.27), 2)
		b.add("block", V(0.005, 0.07, 0.012), N(side * 0.098, 0.01, -0.24), 2)
	end
	for i = 0, 4 do
		b.add("ball", V(0.03, 0.02, 0.05), N(((i % 2) * 2 - 1) * 0.05, 0.1, -0.25 + i * 0.1), 2)
	end
	b.eyes(0.06, 0.03, -0.42, 0.025)
end

function plans.hammerhead(b)
	plans.shark(b)
	b.add("ball", V(0.44, 0.05, 0.11), N(0, 0.01, -0.5), 1)
	b.eyes(0.21, 0.01, -0.5, 0.035)
end

function plans.marlin(b)
	plans.slender(b)
	b.add("cylinder", V(0.36, 0.025, 0.025), N(0, 0.01, -0.68) * A(0, math.pi / 2, 0), 2)
	b.add("wedge", V(0.02, 0.32, 0.55), N(0, 0.22, -0.06), 2)
end

function plans.dolphin(b)
	b.add("ball", V(0.22, 0.24, 0.66), N(0, 0, -0.1), 1)
	b.add("ball", V(0.2, 0.15, 0.58), N(0, -0.06, -0.1), 2)
	b.add("ball", V(0.08, 0.06, 0.2), N(0, -0.03, -0.46), 3)
	local tail = { kind = "nod", pivot = V(0, 0, 0.1), amp = 0.25, phase = 0 }
	b.add("ball", V(0.12, 0.14, 0.42), N(0, 0, 0.27), 1, tail)
	b.add("ball", V(0.32, 0.03, 0.13), N(0, 0, 0.48), 3, tail)
	b.add("wedge", V(0.03, 0.15, 0.16), N(0, 0.17, 0.0) * A(0, math.pi, 0), 3)
	sideFins(b, 0.09, -0.07, -0.2, 0.16, 0.2)
	b.eyes(0.09, 0.02, -0.32, 0.03)
end

function plans.ray(b)
	b.add("ball", V(0.44, 0.12, 0.6), N(0, 0, 0), 1)
	b.add("ball", V(0.4, 0.07, 0.54), N(0, -0.035, 0), 3)
	for _, side in { -1, 1 } do
		local inner = { kind = "flap", pivot = V(side * 0.14, 0, 0), amp = 0.35 * side, phase = 0 }
		local outer = { kind = "flap", pivot = V(side * 0.14, 0, 0), amp = 0.5 * side, phase = -0.6 }
		b.add("ball", V(0.42, 0.06, 0.46), N(side * 0.28, 0, -0.01) * A(0, side * 0.2, 0), 1, inner)
		b.add("ball", V(0.3, 0.035, 0.24), N(side * 0.5, 0, 0.04) * A(0, side * 0.45, 0), 2, outer)
		b.add("ball", V(0.05, 0.04, 0.16), N(side * 0.1, 0, -0.33) * A(0, side * 0.25, 0), 2)
		b.add("ball", V(0.06, 0.02, 0.06), N(side * 0.17, 0.05, 0.06), 2)
	end
	b.add("cylinder", V(0.55, 0.02, 0.02), N(0, 0, 0.54) * A(0, math.pi / 2, 0), 2, sway(0.27, 0.15, 0.5))
	b.eyes(0.13, 0.045, -0.2, 0.05)
end

local function segmented(b: Context, count: number, width: number, height: number, taper: number, amp: number, start: number)
	for i = 0, count - 1 do
		local t = i / (count - 1)
		local scale = 1 - t * taper
		local length = 1 / count
		b.add("ball", V(width * scale, height * scale, length * 1.7), N(0, 0, start + length * (i + 0.5)), if i % 3 == 2 then 2 else 1,
			{ kind = "slither", amp = amp * (0.25 + t), phase = -i * 0.55 })
	end
end

function plans.eel(b)
	segmented(b, 9, 0.1, 0.12, 0.65, 0.07, -0.42)
	b.add("ball", V(0.11, 0.12, 0.2), N(0, 0.005, -0.44), 1)
	b.add("ball", V(0.09, 0.03, 0.13), N(0, -0.04, -0.48), 3)
	b.eyes(0.045, 0.03, -0.48, 0.03)
end

function plans.ribbon(b)
	segmented(b, 11, 0.03, 0.12, 0.55, 0.08, -0.45)
	for i = 0, 9 do
		b.add("block", V(0.008, 0.06, 0.07), N(0, 0.075 - i * 0.003, -0.42 + i * 0.085) * A(-0.4, 0, 0), 2, { kind = "slither", amp = 0.07 * (0.25 + i / 10), phase = -i * 0.55 })
	end
	b.add("ball", V(0.05, 0.13, 0.12), N(0, 0, -0.47), 1)
	b.add("block", V(0.01, 0.16, 0.015), N(0, 0.13, -0.47) * A(0.5, 0, 0), 2)
	b.eyes(0.025, 0.02, -0.49, 0.045)
end

function plans.serpent(b)
	segmented(b, 16, 0.075, 0.085, 0.75, 0.09, -0.42)
	for i = 0, 11 do
		b.add("wedge", V(0.008, 0.05, 0.05), N(0, 0.055 - i * 0.002, -0.38 + i * 0.065) * A(0, math.pi, 0), 2, { kind = "slither", amp = 0.09 * (0.25 + i / 15), phase = -i * 0.55 })
	end
	b.add("ball", V(0.09, 0.08, 0.15), N(0, 0.01, -0.46), 1)
	b.add("ball", V(0.07, 0.025, 0.12), N(0, -0.03, -0.47), 3, { kind = "nod", pivot = V(0, -0.02, -0.4), amp = 0.12, phase = 0 })
	for _, side in { -1, 1 } do
		b.add("wedge", V(0.01, 0.1, 0.07), N(side * 0.035, 0.07, -0.42) * A(-0.7, math.pi, side * -0.4), 2)
		b.add("cylinder", V(0.16, 0.005, 0.005), N(side * 0.05, -0.02, -0.48) * A(0, side * 0.9 + math.pi / 2, 0), 2)
	end
	b.eyes(0.038, 0.025, -0.5, 0.022)
end

function plans.gulper(b)
	b.add("ball", V(0.26, 0.2, 0.32), N(0, 0.06, -0.32), 1)
	b.add("ball", V(0.24, 0.05, 0.34), N(0, -0.09, -0.33), 2, { kind = "nod", pivot = V(0, 0, -0.18), amp = 0.3, phase = 0 })
	for i = 0, 6 do
		b.add("ball", V(0.12, 0.13, 0.17) * (1 - i * 0.12), N(0, 0.03, -0.14 + i * 0.095), 1, { kind = "slither", amp = 0.05 * (0.3 + i / 7), phase = -i * 0.6 })
	end
	b.add("ball", V(0.035, 0.035, 0.05), N(0, 0.03, 0.52), 2, { kind = "slither", amp = 0.07, phase = -4 }, { glow = true })
	b.eyes(0.08, 0.12, -0.42, 0.03)
end

function plans.angler(b)
	b.add("ball", V(0.5, 0.56, 0.66), N(0, 0, 0), 1)
	b.add("ball", V(0.44, 0.2, 0.36), N(0, -0.17, -0.2), 3)
	for i = -3, 3 do
		b.add("block", V(0.025, 0.12, 0.02), N(i * 0.055, -0.06, -0.33 + math.abs(i) * 0.02) * A(0.1, 0, 0), WHITE)
		b.add("block", V(0.02, 0.09, 0.02), N(i * 0.055 + 0.02, -0.15, -0.34 + math.abs(i) * 0.02), WHITE)
	end
	local lure = { kind = "nod", pivot = V(0, 0.25, -0.1), amp = 0.12, phase = 0 }
	b.add("cylinder", V(0.3, 0.02, 0.02), N(0, 0.36, -0.2) * A(0, math.pi / 2, 0) * A(0, 0, 0.55), 1, lure)
	b.add("ball", V(0.09, 0.09, 0.09), N(0, 0.44, -0.36), 2, lure, { glow = true })
	b.add("ball", V(0.18, 0.2, 0.3), N(0, 0, 0.33), 1, sway(0.2, 0.2, 0.4))
	finnedTail(b, 0.46, 0.34, 0.18, 0.4)
	sideFins(b, 0.22, -0.05, 0.05, 0.16, 0.4)
	b.eyes(0.17, 0.12, -0.25, 0.06)
end

function plans.seahorse(b)
	b.add("ball", V(0.2, 0.42, 0.24), N(0, 0.06, 0), 1)
	b.add("ball", V(0.17, 0.34, 0.14), N(0, 0.05, -0.07), 3)
	b.add("ball", V(0.12, 0.22, 0.14), N(0, 0.3, -0.02), 1)
	b.add("ball", V(0.14, 0.14, 0.18), N(0, 0.4, -0.06), 1)
	b.add("cylinder", V(0.2, 0.05, 0.05), N(0, 0.38, -0.2) * A(0, math.pi / 2, 0), 1)
	for i = 0, 5 do
		local angle = i * 0.62
		b.add("ball", V(0.1, 0.12, 0.1) * (1 - i * 0.12), N(0, -0.16 - math.sin(math.min(angle, 1.7)) * 0.24, -math.max(0, angle - 0.9) * 0.09), if i % 2 == 0 then 1 else 2)
	end
	for i = 0, 2 do
		b.add("wedge", V(0.02, 0.09, 0.08), N(0, 0.5 - i * 0.14, 0.06 + i * 0.03) * A(-0.5, math.pi, 0), 2)
	end
	b.add("ball", V(0.02, 0.2, 0.14), N(0, 0.06, 0.16), 2, { kind = "sway", pivot = V(0, 0.06, 0.1), amp = 0.5, phase = 0 })
	b.eyes(0.06, 0.42, -0.09, 0.05)
end

function plans.jelly(b)
	b.add("ball", V(0.72, 0.5, 0.72), N(0, 0.15, 0), 1, { kind = "pulse", amp = 0.12, phase = 0 }, { alpha = 0.35, glass = true })
	b.add("ball", V(0.42, 0.28, 0.42), N(0, 0.18, 0), 2, { kind = "pulse", amp = 0.1, phase = 0 }, { glow = b.glow, alpha = 0.1 })
	b.add("cylinder", V(0.05, 0.7, 0.7), N(0, 0.02, 0) * A(0, 0, math.pi / 2), 3, { kind = "pulse", amp = 0.12, phase = 0.5 }, { alpha = 0.4 })
	for i = 0, 7 do
		local angle = i / 8 * math.pi * 2
		local radius = if i % 2 == 0 then 0.24 else 0.12
		local length = if i % 2 == 0 then 0.7 else 0.5
		b.add("block", V(0.03, length, 0.03), N(math.cos(angle) * radius, -length / 2, math.sin(angle) * radius), if i % 2 == 0 then 3 else 2,
			{ kind = "nod", pivot = V(math.cos(angle) * radius, 0, math.sin(angle) * radius), amp = 0.16, phase = i }, { alpha = 0.25 })
	end
end

function plans.comb(b)
	b.add("ball", V(0.56, 0.86, 0.56), N(0, 0, 0), 1, nil, { alpha = 0.55, glass = true })
	for i = 0, 7 do
		local angle = i / 8 * math.pi * 2
		b.add("ball", V(0.04, 0.72, 0.04), N(math.cos(angle) * 0.25, 0, math.sin(angle) * 0.25), if i % 2 == 0 then 2 else 3, nil, { glow = true })
	end
	b.add("ball", V(0.18, 0.34, 0.18), N(0, 0.1, 0), 2, nil, { alpha = 0.3 })
end

function plans.siphon(b)
	b.add("ball", V(0.07, 0.07, 0.1), N(0, 0, -0.47), 2, nil, { glow = b.glow })
	for i = 0, 13 do
		local motion = { kind = "slither", amp = 0.06 * (0.3 + i / 14), phase = -i * 0.5 }
		b.add("ball", V(0.05, 0.05, 0.06), N(0, 0, -0.4 + i * 0.068), if i % 2 == 0 then 1 else 3, motion, { glow = b.glow and i % 2 == 0, alpha = 0.1 })
		if i % 2 == 1 then
			b.add("block", V(0.008, 0.16, 0.008), N(0, -0.09, -0.4 + i * 0.068), 2, motion, { alpha = 0.35 })
		end
	end
end

function plans.squid(b)
	b.add("ball", V(0.22, 0.22, 0.56), N(0, 0, 0.16), 1)
	b.add("ball", V(0.18, 0.19, 0.2), N(0, 0, -0.14), 1)
	b.add("ball", V(0.225, 0.08, 0.46), N(0, 0.075, 0.16), 2)
	for _, side in { -1, 1 } do
		b.add("ball", V(0.22, 0.025, 0.26), N(side * 0.13, 0, 0.33) * A(0, side * 0.35, 0), 2, { kind = "flap", pivot = V(side * 0.06, 0, 0.3), amp = 0.35 * side, phase = 0 })
	end
	for i = 0, 7 do
		local angle = i / 8 * math.pi * 2
		local x, y = math.cos(angle) * 0.06, math.sin(angle) * 0.06
		local length = if i == 1 or i == 3 then 0.46 else 0.28
		b.add("ball", V(0.036, 0.036, length * 1.1), N(x, y, -0.22 - length / 2), if i % 2 == 0 then 1 else 3, { kind = "nod", pivot = V(x, y, -0.22), amp = 0.13, phase = i * 0.8 })
	end
	b.eyes(0.085, 0.02, -0.15, 0.07)
end

function plans.octopus(b)
	b.add("ball", V(0.36, 0.42, 0.44), N(0, 0.22, 0.08), 1)
	b.add("ball", V(0.26, 0.2, 0.26), N(0, 0.04, -0.03), 1)
	b.add("ball", V(0.24, 0.2, 0.34), N(0, 0.36, 0.1), 2)
	for i = 0, 7 do
		local angle = i / 8 * math.pi * 2 + 0.39
		local dx, dz = math.cos(angle), math.sin(angle)
		local motion = { kind = "flap", pivot = V(dx * 0.1, 0, dz * 0.1), amp = 0.14, phase = i * 0.8 }
		b.add("ball", V(0.3, 0.085, 0.085), N(dx * 0.2, -0.05, dz * 0.2) * A(0, -angle, -0.25), 1, motion)
		b.add("ball", V(0.26, 0.05, 0.05), N(dx * 0.42, -0.11, dz * 0.42) * A(0, -angle + 0.3, -0.1), 3, motion)
	end
	b.eyes(0.12, 0.12, -0.1, 0.08)
end

function plans.nautilus(b)
	b.add("ball", V(0.32, 0.66, 0.66), N(0, 0.08, 0.1), 1)
	b.add("ball", V(0.34, 0.4, 0.4), N(0, 0.13, 0.16), 2)
	b.add("ball", V(0.36, 0.2, 0.2), N(0, 0.16, 0.18), 1)
	b.add("ball", V(0.26, 0.28, 0.24), N(0, -0.08, -0.2), 3)
	for i = 0, 6 do
		local x, y = (i - 3) * 0.035, -0.12 + (i % 2) * 0.05
		b.add("block", V(0.025, 0.025, 0.24), N(x, y, -0.4) * A(-0.1, (i - 3) * -0.08, 0), 3, { kind = "nod", pivot = V(x, y, -0.28), amp = 0.15, phase = i })
	end
	b.eyes(0.12, -0.02, -0.24, 0.08)
end

function plans.turtle(b)
	b.add("ball", V(0.62, 0.3, 0.72), N(0, 0.04, 0.05), 1)
	b.add("ball", V(0.56, 0.16, 0.66), N(0, -0.05, 0.05), 3)
	for i = 0, 5 do
		b.add("ball", V(0.17, 0.05, 0.17), N(((i % 2) - 0.5) * 0.24, 0.165 - math.abs(i // 2 - 1) * 0.025, -0.14 + (i // 2) * 0.19), 2)
	end
	b.add("ball", V(0.17, 0.15, 0.22), N(0, 0.02, -0.42), 2, { kind = "nod", pivot = V(0, 0, -0.3), amp = 0.08, phase = 0 })
	for _, side in { -1, 1 } do
		b.add("ball", V(0.46, 0.05, 0.18), N(side * 0.42, 0, -0.2) * A(0, side * -0.45, 0), 2, { kind = "flap", pivot = V(side * 0.24, 0, -0.16), amp = 0.5 * side, phase = 0 })
		b.add("ball", V(0.22, 0.04, 0.13), N(side * 0.28, -0.02, 0.38) * A(0, side * 0.6, 0), 2, { kind = "flap", pivot = V(side * 0.18, 0, 0.34), amp = 0.25 * side, phase = 1.2 })
	end
	b.eyes(0.07, 0.05, -0.47, 0.035)
end

function plans.mola(b)
	b.add("ball", V(0.18, 0.74, 0.8), N(0, 0, 0), 1)
	b.add("ball", V(0.19, 0.5, 0.6), N(0, -0.1, -0.05), 3)
	b.add("wedge", V(0.04, 0.5, 0.2), N(0, 0.52, 0.22) * A(0, math.pi, 0), 2, { kind = "flap", pivot = V(0, 0.3, 0.2), amp = 0.3, phase = 0 })
	b.add("wedge", V(0.04, 0.5, 0.2), N(0, -0.52, 0.22) * A(0, math.pi, math.pi), 2, { kind = "flap", pivot = V(0, -0.3, 0.2), amp = -0.3, phase = 0 })
	b.add("ball", V(0.05, 0.6, 0.14), N(0, 0, 0.4), 2, sway(0.34, 0.25, 0.6))
	sideFins(b, 0.08, 0, -0.05, 0.14, 0.4)
	b.eyes(0.085, 0.08, -0.27, 0.06)
end

function plans.whale(b)
	b.add("ball", V(0.24, 0.24, 0.72), N(0, 0, -0.13), 1)
	b.add("ball", V(0.22, 0.15, 0.6), N(0, -0.06, -0.18), 3)
	for i = -3, 3 do
		b.add("ball", V(0.008, 0.012, 0.34), N(i * 0.026, -0.128 + math.abs(i) * 0.006, -0.25), 2, nil, { glow = b.glow })
	end
	local tail = { kind = "nod", pivot = V(0, 0, 0.12), amp = 0.14, phase = 0 }
	b.add("ball", V(0.13, 0.13, 0.5), N(0, 0.005, 0.27), 1, tail)
	for _, side in { -1, 1 } do
		b.add("ball", V(0.2, 0.022, 0.09), N(side * 0.09, 0.01, 0.51) * A(0, side * -0.45, 0), 1, tail)
		b.add("ball", V(0.22, 0.025, 0.08), N(side * 0.18, -0.06, -0.18) * A(0, side * -0.55, side * -0.35), 1, { kind = "flap", pivot = V(side * 0.1, -0.05, -0.18), amp = 0.16 * side, phase = 0.5 })
	end
	for i = 0, 5 do
		b.add("ball", V(0.022, 0.02, 0.03), N(((i * 37) % 11 - 5) * 0.015, 0.115 - i * 0.004, -0.34 + i * 0.1), 2, nil, { glow = b.glow })
	end
	b.add("wedge", V(0.015, 0.05, 0.07), N(0, 0.105, 0.17) * A(0, math.pi, 0), 1)
	b.eyes(0.108, -0.02, -0.33, 0.016)
end

function plans.stag(b)
	b.add("ball", V(0.24, 0.28, 0.6), N(0, 0.1, 0.04), 1)
	b.add("ball", V(0.13, 0.36, 0.17), N(0, 0.32, -0.27) * A(-0.5, 0, 0), 1)
	b.add("ball", V(0.12, 0.13, 0.26), N(0, 0.47, -0.42) * A(-0.2, 0, 0), 1)
	for _, side in { -1, 1 } do
		for index, z in { -0.18, 0.26 } do
			b.add("ball", V(0.07, 0.62, 0.08), N(side * 0.08, -0.23, z), 1, { kind = "nod", pivot = V(side * 0.08, 0.05, z), amp = 0.35, phase = (side + 1) * 1.57 + index * 3.14 })
		end
		b.add("block", V(0.025, 0.36, 0.025), N(side * 0.12, 0.68, -0.34) * A(0.15, 0, side * -0.5), 2, nil, { glow = true })
		for i = 0, 2 do
			b.add("block", V(0.018, 0.2, 0.018), N(side * (0.13 + i * 0.055), 0.68 + i * 0.08, -0.39) * A(-0.7, 0, side * (0.2 - i * 0.3)), 2, nil, { glow = true })
		end
	end
	for i = 0, 5 do
		b.add("ball", V(0.03, 0.03, 0.03), N(((i % 2) * 2 - 1) * 0.1, 0.19, -0.12 + i * 0.07), 2, nil, { glow = true })
	end
	b.eyes(0.05, 0.5, -0.46, 0.03)
end

function plans.crab(b)
	b.add("ball", V(0.6, 0.26, 0.42), N(0, 0.06, 0), 1)
	b.add("ball", V(0.5, 0.14, 0.34), N(0, 0.14, 0.01), 2, nil, { glow = b.glow })
	for _, side in { -1, 1 } do
		for i = 0, 3 do
			-- Thigh rises from the shell to the knee, shin drops from the knee to the seabed.
			local z = -0.13 + i * 0.09
			local motion = { kind = "flap", pivot = V(side * 0.22, 0.05, z), amp = 0.14, phase = i * 1.6 }
			local spread = (i - 1.5) * 0.07
			local hip, knee, foot = V(side * 0.2, 0.05, z), V(side * 0.44, 0.17, z + spread), V(side * 0.56, -0.14, z + spread * 2)
			for index, ends in { { hip, knee }, { knee, foot } } do
				local along = ends[2] - ends[1]
				b.add("ball", V(0.055, 0.055, along.Magnitude * 1.12), CFrame.lookAt((ends[1] + ends[2]) / 2, ends[2]), if index == 1 then 1 else 3, motion)
			end
		end
		b.add("ball", V(0.12, 0.1, 0.2), N(side * 0.26, 0.05, -0.27) * A(0, side * 0.4, 0), 1)
		b.add("ball", V(0.17, 0.13, 0.22), N(side * 0.22, 0.05, -0.43) * A(0, side * 0.3, 0), 2, { kind = "sway", pivot = V(side * 0.26, 0.05, -0.3), amp = 0.12, phase = side })
		b.add("cylinder", V(0.1, 0.025, 0.025), N(side * 0.09, 0.19, -0.19) * A(0, 0, math.pi / 2), 1)
	end
	b.eyes(0.09, 0.25, -0.19, 0.055)
end

local function longBody(b: Context, claw: number)
	b.add("ball", V(0.2, 0.2, 0.4), N(0, 0.05, -0.16), 1)
	for i = 0, 4 do
		b.add("ball", V(0.18 - i * 0.018, 0.17 - i * 0.018, 0.14), N(0, 0.05 - i * i * 0.004, 0.06 + i * 0.09), if i % 2 == 0 then 2 else 1, { kind = "nod", pivot = V(0, 0.05, 0), amp = 0.05, phase = i })
	end
	b.add("ball", V(0.26, 0.03, 0.14), N(0, -0.02, 0.52), 3)
	for _, side in { -1, 1 } do
		b.add("block", V(0.008, 0.008, 0.6), N(side * 0.12, 0.15, -0.58) * A(0.3, side * -0.35, 0), 3, { kind = "sway", pivot = V(side * 0.04, 0.08, -0.32), amp = 0.12, phase = side })
		for i = 0, 3 do
			b.add("block", V(0.16, 0.02, 0.02), N(side * 0.15, -0.04, -0.24 + i * 0.09) * A(0, 0, side * -0.8), 3, { kind = "flap", pivot = V(side * 0.08, 0, -0.24 + i * 0.09), amp = 0.2, phase = i * 1.5 })
		end
		if claw > 0 then
			b.add("block", V(0.05, 0.05, 0.22), N(side * 0.16, 0.02, -0.38) * A(0, side * 0.35, 0), 1)
			b.add("ball", V(claw * 0.6, claw * 0.45, claw), N(side * 0.19, 0.02, -0.56), 2, { kind = "sway", pivot = V(side * 0.18, 0, -0.46), amp = 0.12, phase = side * 2 })
		end
	end
	b.eyes(0.06, 0.12, -0.33, 0.045)
end

function plans.shrimp(b)
	longBody(b, 0)
end

function plans.lobster(b)
	longBody(b, 0.24)
end

function plans.star(b)
	b.add("ball", V(0.32, 0.18, 0.32), N(0, 0.02, 0), 1)
	for i = 0, 4 do
		local angle = i / 5 * math.pi * 2
		local dx, dz = math.cos(angle), math.sin(angle)
		b.add("ball", V(0.46, 0.13, 0.17), N(dx * 0.26, 0, dz * 0.26) * A(0, -angle, 0), 1, { kind = "flap", pivot = V(dx * 0.1, 0, dz * 0.1), amp = 0.04, phase = i })
		for j = 1, 3 do
			b.add("ball", V(0.05, 0.05, 0.05), N(dx * j * 0.12, 0.075 - j * 0.008, dz * j * 0.12), if j == 2 then 3 else 2)
		end
	end
end

function plans.urchin(b)
	b.add("ball", V(0.42, 0.36, 0.42), N(0, 0, 0), 1, nil, { glow = b.glow })
	for i = 0, 21 do
		-- Even spread of spines over the upper sphere.
		local y = 1 - i / 21 * 1.35
		local ring = math.sqrt(math.max(0, 1 - y * y))
		local angle = i * 2.39996
		local direction = V(math.cos(angle) * ring, y, math.sin(angle) * ring)
		b.add("block", V(0.022, 0.022, 0.42), CFrame.lookAt(direction * 0.32, direction * 2, if math.abs(y) > 0.98 then V(1, 0, 0) else V(0, 1, 0)), if i % 3 == 0 then 2 else 3, nil, { glow = b.glow and i % 3 == 0 })
	end
end

function plans.slug(b)
	b.add("ball", V(0.3, 0.2, 0.9), N(0, 0, 0), 1)
	b.add("ball", V(0.42, 0.06, 0.96), N(0, -0.05, 0), 3, { kind = "pulse", amp = 0.15, phase = 0 })
	for i = 0, 4 do
		b.add("ball", V(0.09, 0.04, 0.12), N(((i % 2) - 0.5) * 0.1, 0.09, -0.24 + i * 0.12), 2)
	end
	for i = 0, 4 do
		local angle = (i / 4 - 0.5) * 2
		b.add("ball", V(0.035, 0.17, 0.035), N(math.sin(angle) * 0.09, 0.15, 0.3 + math.cos(angle) * 0.04) * A(0.3, 0, -angle * 0.5), 2, { kind = "sway", pivot = V(0, 0.08, 0.3), amp = 0.15, phase = i })
	end
	for _, side in { -1, 1 } do
		b.add("ball", V(0.035, 0.16, 0.035), N(side * 0.07, 0.14, -0.36) * A(-0.3, 0, side * -0.3), 2)
	end
end

function plans.worm(b)
	for i = 0, 4 do
		local angle = i / 5 * math.pi * 2
		local radius = if i == 0 then 0 else 0.2
		local x, z = math.cos(angle) * radius, math.sin(angle) * radius
		local height = 0.55 + (i * 0.17) % 0.4
		local motion = { kind = "flap", pivot = V(x, 0, z), amp = 0.07, phase = i * 1.3 }
		b.add("cylinder", V(height, 0.1, 0.1), N(x, height / 2, z) * A(0, 0, math.pi / 2), 1, motion)
		b.add("ball", V(0.17, 0.26, 0.17), N(x, height + 0.09, z), 2, motion)
		b.add("ball", V(0.09, 0.2, 0.09), N(x, height + 0.17, z), 3, motion)
	end
end

-- `length` overrides the natural size, for leviathans.
function CreatureBuilder.build(speciesId: string, length: number?): Built
	local species = Species.ById[speciesId]
	local size = length or species.size
	local model = Instance.new("Model")
	model.Name = species.name
	local colors = { Make.color(species.colors[1]), Make.color(species.colors[2]), Make.color(species.colors[3]) }
	local rig: { Joint } = {}

	local root = Make.part({ name = "Root", size = V(0.2, 0.2, 0.2), cf = CFrame.new(), color = colors[1], transparency = 1, parent = model })
	table.insert(rig, { part = root, rest = CFrame.new(), amp = 0, phase = 0 })
	model.PrimaryPart = root

	local context: Context = {} :: any
	context.s, context.c, context.glow = size, colors, species.glow
	context.add = function(shape: string, partSize: Vector3, cf: CFrame, colorIndex: number | Color3, motion: any?, options: any?): BasePart
		local look: any = options or {}
		local partColor = if type(colorIndex) == "number" then colors[colorIndex] else colorIndex :: Color3
		local part = Make.part({
			shape = shape,
			size = partSize * size,
			cf = CFrame.new(cf.Position * size) * cf.Rotation,
			color = partColor,
			material = if look.glow then NEON elseif look.glass then GLASS else nil,
			transparency = look.alpha,
			parent = model,
		})
		table.insert(rig, {
			part = part,
			rest = part.CFrame,
			kind = motion and motion.kind,
			pivot = motion and motion.pivot and motion.pivot * size,
			amp = if motion then (if motion.kind == "slither" then motion.amp * size else motion.amp) else 0,
			phase = motion and motion.phase or 0,
		})
		return part
	end
	context.eyes = function(x: number, y: number, z: number, eye: number)
		for _, side in { -1, 1 } do
			context.add("ball", V(eye, eye, eye), CFrame.new(side * x, y, z), if species.glow then 2 else WHITE, nil, { glow = species.glow })
			context.add("ball", V(eye, eye, eye) * 0.62, CFrame.new(side * (x + eye * 0.3), y, z - eye * 0.12), BLACK)
		end
	end
	plans[species.body](context)

	-- Bioluminescent spots along the flanks.
	local light: PointLight? = nil
	if species.glow then
		if species.body == "fish" or species.body == "shark" or species.body == "eel" or species.body == "ribbon" or species.body == "slender" or species.body == "serpent" or species.body == "ray" or species.body == "disc" then
			local reach = if species.body == "disc" then 0.09 elseif species.body == "ray" then 0.2 elseif species.body == "fish" then 0.14 elseif species.body == "shark" then 0.1 else 0.045
			for i = 0, 5 do
				for _, side in { -1, 1 } do
					context.add("ball", V(0.03, 0.03, 0.03), CFrame.new(side * reach, if species.body == "ray" then 0.05 else -0.02, -0.3 + i * 0.09), 2,
						if species.body == "eel" or species.body == "ribbon" or species.body == "serpent" then { kind = "slither", amp = 0.03, phase = -i * 0.55 } else nil, { glow = true })
				end
			end
		end
		local glow = Instance.new("PointLight")
		glow.Color = colors[2]
		glow.Range = math.clamp(size * 2 + 6, 8, 45)
		glow.Brightness = 1.4
		glow.Parent = root
		light = glow
	end
	return { model = model, rig = rig, light = light }
end

-- Recolours a creature as a prismatic variant: a pearl gradient from nose to tail, with sparkles.
function CreatureBuilder.prismatic(built: Built)
	local low: number, high: number = math.huge, -math.huge
	for _, joint in built.rig do
		low = math.min(low, joint.rest.Position.Z)
		high = math.max(high, joint.rest.Position.Z)
	end
	local span = math.max(high - low, 0.01)
	for _, joint in built.rig do
		local part = joint.part
		local value = math.max(part.Color.R, part.Color.G, part.Color.B)
		-- Leave pupils and the whites of the eyes alone.
		if part.Transparency < 1 and part.Color ~= BLACK and part.Color ~= WHITE then
			local along = (joint.rest.Position.Z - low) / span
			part.Color = Color3.fromHSV((0.52 + along * 0.55) % 1, 0.42, math.clamp(0.7 + value * 0.3, 0, 1))
			part.Reflectance = 0.12
		end
	end
	local root = built.rig[1].part
	local sparkle = Instance.new("ParticleEmitter")
	sparkle.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	sparkle.Color = ColorSequence.new(Color3.fromRGB(255, 214, 250), Color3.fromRGB(170, 240, 255))
	sparkle.Size = NumberSequence.new(0.35, 0)
	sparkle.LightEmission, sparkle.Rate = 1, 14
	sparkle.Lifetime, sparkle.Speed = NumberRange.new(1, 2), NumberRange.new(1, 3)
	sparkle.SpreadAngle = Vector2.new(180, 180)
	sparkle.Parent = root
	local light = built.light or Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = Color3.fromRGB(255, 200, 245), 18, 1.6
	light.Parent = root
	built.light = light
end

-- World CFrame of a joint at time `t` for a creature at `root`.
function CreatureBuilder.pose(joint: Joint, root: CFrame, t: number): CFrame
	local kind = joint.kind
	if not kind then
		return root * joint.rest
	end
	local wave = math.sin(t + joint.phase) * joint.amp
	if kind == "slither" then
		return root * CFrame.new(wave, 0, 0) * joint.rest
	elseif kind == "pulse" then
		return root * CFrame.new(0, wave * joint.part.Size.Y, 0) * joint.rest
	end
	local pivot = joint.pivot or Vector3.zero
	local turn = if kind == "sway" then CFrame.Angles(0, wave, 0) elseif kind == "flap" then CFrame.Angles(0, 0, wave) else CFrame.Angles(wave, 0, 0)
	return root * CFrame.new(pivot) * turn * CFrame.new(-pivot) * joint.rest
end

return CreatureBuilder
