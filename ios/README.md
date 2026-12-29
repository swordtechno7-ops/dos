# Vake Rush for iPhone

`VakeRush.xcodeproj` is the app. The game inside it is `VakeRush/index.html`, made by `node tools/build.mjs --appstore`. Run that again after changing anything in `src/`. This edition sells the two premium vehicles through Apple. It uses the real vehicle and shop names, with plain badges in place of maker logos. `store/LISTING.md` explains how to switch to made-up names.

`store/` holds the App Store text, the privacy policy and the screenshots (6.9-inch iPhone).

## Before the first upload

1. Join the [Apple Developer Program](https://developer.apple.com/programs/).
2. In App Store Connect, open **Business** and accept the Paid Apps agreement with your bank and tax details. In-app purchases do not work without it.
3. Under **Certificates, Identifiers & Profiles**, register the bundle ID `ge.vakerush.game`. If it is taken, choose another, change `BUNDLE` in `make-project.rb`, run it, and change the ID in `VakeRushTests/Products.storekit`.
4. In App Store Connect, add a new iOS app with that bundle ID, then create the two in-app purchases from `store/LISTING.md`.

## Upload without a Mac

GitHub's Macs can build, sign and upload the app.

1. This workflow must be on the repository's main branch before its button appears.
2. In App Store Connect, open **Users and Access > Integrations > App Store Connect API** and make a team key with the **Admin** role. Download the `.p8` file. Apple lets you download it only once.
3. On GitHub, open **Settings > Secrets and variables > Actions** and add:

   | Secret | Value |
   |---|---|
   | `APPLE_API_KEY` | the whole text of the `.p8` file |
   | `APPLE_API_KEY_ID` | the Key ID |
   | `APPLE_API_ISSUER` | the Issuer ID above the key list |
   | `APPLE_TEAM_ID` | your Team ID, from the Membership page |

4. Open **Actions > iPhone app > Run workflow**, switch on the upload and run it.
5. The build appears under **TestFlight** after Apple processes it. Try it on your own iPhone, then choose it for the App Store version and send it for review together with both purchases.

Never put the `.p8` file in this repository. The repository is public.

## Upload with a Mac

Open `VakeRush.xcodeproj` in Xcode, choose your team under **Signing & Capabilities**, then **Product > Archive** and **Distribute App**.
