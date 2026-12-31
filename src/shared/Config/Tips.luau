--!strict
-- Gameplay hints, shown on the How to Play screen and one at a time while the game loads.
-- {Scan}, {Camera} and other binding names become the key on keyboards and the button's name on touch.
local Tips: { { id: string, name: string, list: { { string } } } } = {
	{ id = "start", name = "First dive", list = {
		{ "Down the pier", "You start on land. Walk down the pier, jump in, and use a ladder to climb out again." },
		{ "Scan everything", "Aim at an animal and use {Scan}. The first scan of a species pays far more than any later one." },
		{ "Follow the tracker", "The First Light expedition on your screen walks you through scanning, photographs and selling." },
		{ "Where to go", "When an objective has a place, the tracker says where, and a pink marker shows the way. Click or tap the directions to mark another objective, or to hide the marker." },
		{ "Get paid", "Sell at any research terminal, or carry your finds to the Trading Hall and haggle for more." },
	} },
	{ id = "money", name = "Making Credits", list = {
		{ "Scans and photos weigh nothing", "Only samples and minerals use storage, so a full hold never has to stop you exploring." },
		{ "Variety beats bulk", "Selling the same species again and again slowly lowers its price. New species always pay best." },
		{ "Sell deep", "Deeper stations pay more for the same find. Hold rare finds until you reach the next station." },
		{ "Daily grant", "Log in every day. The research grant grows until day 7 and with your rank." },
		{ "Take contracts", "Keep three contracts running. Most of them finish while you explore anyway." },
	} },
	{ id = "haggle", name = "Haggling", list = {
		{ "Know your buyer", "Each buyer loves one kind of argument and hates another. Read their description before you start." },
		{ "Bring what they like", "A counter full of a buyer's favourite things raises the most they will pay." },
		{ "Check who is short", "What buyers need changes every 15 minutes. Bringing it earns a better price." },
		{ "Do not get greedy", "Naming a price far above their limit offends them, and an offended buyer stops talking to you." },
	} },
	{ id = "photo", name = "Photography", list = {
		{ "Fill the frame", "Use {Camera}, get close, centre the animal and wait for focus. Quality decides what the photo is worth." },
		{ "Approach slowly", "Sprinting startles wildlife. Drift in and shy species will let you stay." },
		{ "Shots through walls fail", "The animal has to be in clear view. Rocks and coral block the picture." },
	} },
	{ id = "survive", name = "Staying alive", list = {
		{ "Watch your oxygen", "Sprinting burns it faster. It refills at the surface and inside stations." },
		{ "Respect the depth", "Going deeper than your suit allows hurts. Buy or upgrade a suit before you follow the slope down." },
		{ "Rescue has a price", "If you black out you are rescued, but lose a fifth of your samples and minerals. Sell before a risky dive." },
		{ "Submarines are shelter", "A submarine carries you far deeper than a suit. Mind its own depth limit and battery." },
	} },
	{ id = "explore", name = "Exploring", list = {
		{ "New regions can be free", "Register enough species in one region and the next one opens without paying." },
		{ "Go inside", "The MV Halcyon, the Grand Temple and the Unlisted Wreck can be entered, and hide the best loot." },
		{ "Answer the call", "Ocean events are marked on the map. Everyone who helps is paid, so go even if you arrive late." },
		{ "Look for a shimmer", "About one animal in eighty is prismatic. Scan it before it swims away." },
		{ "Dive together", "Press {Team} to form a team. Close to teammates you earn more experience, and their finds count for your contracts." },
		{ "Point things out", "In a team, {Ping} marks whatever you are looking at for everyone. Type /team to chat with them only." },
		{ "Come back at night", "Some species only appear at certain times of day. The database lists when." },
	} },
}

return Tips
