--!strict
local function hex(value: string): Color3
	return Color3.fromHex(value)
end

export type Theme = {
	back: Color3,
	surface: Color3,
	raised: Color3,
	line: Color3,
	text: Color3,
	muted: Color3,
	accent: Color3,
	onAccent: Color3,
}

return {
	-- Station interfaces
	Deep = {
		back = hex("08131D"), surface = hex("0E1F2D"), raised = hex("163147"), line = hex("25506F"),
		text = hex("ECF6FC"), muted = hex("8EABBF"), accent = hex("35D0E6"), onAccent = hex("04222A"),
	} :: Theme,
	-- Robux shop: deliberately unlike every in-game shop
	Premium = {
		back = hex("1B1033"), surface = hex("281A4A"), raised = hex("3A2768"), line = hex("6A4BB0"),
		text = hex("FFF7E8"), muted = hex("BDAADF"), accent = hex("FFC94D"), onAccent = hex("33230A"),
	} :: Theme,
	Good = hex("5FD38D"),
	Bad = hex("FF6B6B"),
	Credits = hex("FFD166"),
	Bold = Enum.Font.GothamBold,
	Medium = Enum.Font.GothamMedium,
	Body = Enum.Font.Gotham,
}
