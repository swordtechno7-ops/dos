--!strict
-- Rates a photograph from camera pose and creature pose. Used by the server to score and by the
-- client to preview, so the viewfinder reading is honest.
local PhotoScore = {}

PhotoScore.BaseFov = 70

function PhotoScore.fov(zoom: number): number
	return math.deg(2 * math.atan(math.tan(math.rad(PhotoScore.BaseFov / 2)) / math.max(zoom, 1)))
end

-- Returns nil when the creature is out of frame or range; otherwise quality in 0..1.
function PhotoScore.rate(camera: CFrame, fov: number, target: CFrame, size: number, stats: any, focus: number, bonus: number): number?
	local offset = camera:PointToObjectSpace(target.Position)
	local distance = -offset.Z
	-- Very large animals can be photographed from further away.
	if distance < 1 or distance > stats.range + size * 2 then
		return nil
	end
	local halfHeight = math.tan(math.rad(fov / 2)) * distance
	local x, y = math.abs(offset.X) / halfHeight, math.abs(offset.Y) / halfHeight
	if x > 1.45 or y > 0.95 then
		return nil
	end
	local centering = 1 - math.clamp(math.sqrt(x * x + y * y) / 1.2, 0, 1)
	-- Ideal framing: the animal spans 45-120% of the frame height.
	local fill = size / (halfHeight * 2)
	local framing
	if fill < 0.45 then
		framing = math.clamp(fill / 0.45, 0, 1) ^ 0.6
	elseif fill <= 1.2 then
		framing = 1
	else
		framing = math.clamp(1 - (fill - 1.2) / 3, 0.4, 1)
	end
	-- Side-on and three-quarter views identify a species best.
	local side = 1 - math.abs(target.LookVector:Dot(camera.LookVector)) * 0.35
	local composition = 0.35 * centering + 0.45 * framing + 0.2 * side
	local sharp = 0.55 + 0.45 * math.clamp(focus, 0, 1)
	return math.clamp(stats.quality * (0.35 + 0.72 * composition) * sharp + 0.1 * composition + bonus, 0.05, 1)
end

return PhotoScore
