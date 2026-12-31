--!strict
-- The buyers in the Trading Hall. `likes` are cargo kinds they pay extra for ("rare" means Very Rare
-- and up), `loves` and `hates` are arguments, `generosity` raises their limit, `patience` is how many
-- times they will hear you out.
export type Buyer = {
	id: string, name: string, title: string, about: string,
	likes: { string }, loves: string, hates: string, generosity: number, patience: number,
	coat: string, trousers: string, skin: string, hair: string, hat: string, color: string,
	lines: { [string]: { string } },
}

local Buyers: { Buyer } = {
	{
		id = "marlow", name = "Marlow Finch", title = "Fish merchant", about = "Buys by the crate and talks by the hour. Easy to like, hard to rush.",
		likes = { "sample" }, loves = "story", hates = "bluff", generosity = 0.08, patience = 6,
		coat = "3F6E8C", trousers = "2B3947", skin = "D9A982", hair = "7A4A2A", hat = "cap", color = "4DC3FF",
		lines = {
			greet = { "Morning! Let's see what the tide brought you.", "Ah, a fresh catch of knowledge. Put it on the counter." },
			great = { "Ha! Now that is worth a few more coins.", "You had me at 'there I was'. Fine, more for you." },
			good = { "Mm. Fair point. I can move a little.", "All right, all right. A bit more." },
			weak = { "I've heard better from the gulls.", "That does not change what it is worth to me." },
			bad = { "Now don't go spoiling a nice morning.", "That's no way to treat a friend." },
			final = { "That's my last word. Take it or sail on.", "Pockets are empty. This is all there is." },
			deal = { "Shake on it! Pleasure as always.", "Done! Tell your friends about old Marlow." },
			leave = { "I think we're finished here. Come back when you've cooled off." },
		},
	},
	{
		id = "imani", name = "Dr. Imani Okafor", title = "Museum curator", about = "Wants clean data and says so. Show her good work and she pays for it.",
		likes = { "scan" }, loves = "quality", hates = "flatter", generosity = 0.1, patience = 5,
		coat = "6B4FA0", trousers = "2F2A3D", skin = "6B4226", hair = "1C1512", hat = "glasses", color = "9D8CFF",
		lines = {
			greet = { "Let me see the readings before we talk about money.", "Welcome. I hope you kept proper notes." },
			great = { "These are excellent. The museum can stretch for this.", "Clean signal, full profile. You have earned that." },
			good = { "Reasonable. I will adjust the figure.", "I can defend that number to the board." },
			weak = { "That is an opinion, not evidence.", "I would need more than that." },
			bad = { "Please. I have a doctorate, not an ego.", "Let us stay professional." },
			final = { "That is the entire acquisition budget. Yes or no?", "I cannot sign for more than this." },
			deal = { "Agreed. This will hang where people can see it.", "Excellent. Thank you for doing this properly." },
			leave = { "I have a lecture to prepare. Good day." },
		},
	},
	{
		id = "rusk", name = "Captain Rusk", title = "Retired submariner", about = "Has seen everything twice. Respects nerve and nothing else.",
		likes = { "scan", "photo" }, loves = "bluff", hates = "flatter", generosity = 0.05, patience = 4,
		coat = "2E3A46", trousers = "1D242C", skin = "C68E6A", hair = "D8D8D8", hat = "captain", color = "F2B632",
		lines = {
			greet = { "Speak up. What have you got?", "You've got salt in your hair. Good. Show me." },
			great = { "Ha! Walk then. ...No, wait. Come back here.", "You've got nerve. I'll pay for nerve." },
			good = { "Hrm. A little more, then.", "Fine. Don't let it go to your head." },
			weak = { "I've scraped better off my hull.", "Is that all?" },
			bad = { "Save the sugar for your tea.", "Don't waste my time." },
			final = { "Final offer. I don't say things twice.", "That's the bottom of the locker." },
			deal = { "Done. Now get back in the water.", "Good trade. You'll do." },
			leave = { "We're done. Off my deck." },
		},
	},
	{
		id = "priya", name = "Priya Vale", title = "Magazine editor", about = "The next cover is always due yesterday. Pays for pictures nobody else has.",
		likes = { "photo" }, loves = "rarity", hates = "story", generosity = 0.1, patience = 5,
		coat = "D9486E", trousers = "33242E", skin = "A8714B", hair = "241A1A", hat = "bun", color = "FF6FB5",
		lines = {
			greet = { "Tell me you brought me a cover.", "Quick, I have a deadline. What is it?" },
			great = { "Nobody else has this? Oh, that changes everything.", "Exclusive? Say no more. Well, say a number." },
			good = { "I can find a bit more in the budget.", "Okay, okay. It is growing on me." },
			weak = { "Our readers will scroll right past that.", "Pretty. Not that pretty." },
			bad = { "Short version, please. I have a deadline!", "You have lost me, and I am paid to listen." },
			final = { "That is the whole page budget. In or out?", "Last call, the printer is waiting." },
			deal = { "Front page. You are a star.", "Sold! Sending it to layout right now." },
			leave = { "I have to run. Another time." },
		},
	},
	{
		id = "tobias", name = "Tobias Grell", title = "Gem trader", about = "Weighs everything, including your words. Quiet, sharp and patient.",
		likes = { "mineral" }, loves = "quality", hates = "bluff", generosity = 0.07, patience = 7,
		coat = "4F6B4A", trousers = "2A2F28", skin = "E3BC9A", hair = "4A3B30", hat = "beard", color = "7FE0A0",
		lines = {
			greet = { "Slowly now. Let it catch the light.", "Set it down gently. We have time." },
			great = { "Yes. I see it. I was hoping you would not notice.", "You know what you are holding. Good." },
			good = { "A few more, then. You argue well.", "Hm. I can go a shade higher." },
			weak = { "The scale does not agree.", "Words weigh nothing here." },
			bad = { "The door is behind you, if you mean it.", "I do not buy from people in a hurry." },
			final = { "There. That is what it weighs.", "My last figure. Think it over." },
			deal = { "A fair trade. My favourite kind.", "Settled. Mind the step." },
			leave = { "Another day, perhaps." },
		},
	},
	{
		id = "sorrel", name = "Madame Sorrel", title = "Private collector", about = "Collects what others cannot find. Enjoys being told she has taste.",
		likes = { "rare" }, loves = "flatter", hates = "quality", generosity = 0.13, patience = 4,
		coat = "8A2F3C", trousers = "3A1A22", skin = "EBC7AE", hair = "B23A2E", hat = "wide", color = "FF8A65",
		lines = {
			greet = { "Surprise me, darling. So few people do.", "I only buy what my friends cannot." },
			great = { "Oh, you do have an eye. For people, I mean.", "How perceptive. You may have a little more." },
			good = { "I suppose it would look well by the window.", "Very well. A touch more." },
			weak = { "I have three of those. In the cellar.", "Charming, but no." },
			bad = { "Must we talk about numbers and percentages?", "How dreadfully technical." },
			final = { "That is my offer, darling. I never beg.", "One more word and I shall be bored." },
			deal = { "Marvellous. Have it wrapped.", "Delightful. We must do this again." },
			leave = { "I am bored now. Goodbye." },
		},
	},
}

local ById: { [string]: Buyer } = {}
for _, buyer in Buyers do
	ById[buyer.id] = buyer
end

return { List = Buyers, ById = ById }
