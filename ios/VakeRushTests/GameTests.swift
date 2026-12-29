import StoreKitTest
import XCTest
@testable import VakeRush

@MainActor
final class GameTests: XCTestCase {
    private var game: GameController {
        get throws {
            let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
            return try XCTUnwrap(scene?.windows.first?.rootViewController as? GameController)
        }
    }

    private func run(_ script: String) async throws -> String {
        String(describing: try await game.web.evaluateJavaScript("String(\(script))") as Any)
    }

    private func wait(_ script: String, seconds: Double = 90) async throws {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end {
            if let text = try? await run(script), text.contains("true") { return }
            try await Task.sleep(nanoseconds: 500_000_000)
        }
        let state = (try? await run("[typeof ready==='undefined'?'no page':ready,typeof state==='undefined'?'':state,typeof loadError==='undefined'?'':loadError]")) ?? "no answer"
        XCTFail("Timed out: \(script). Page: \(state)")
    }

    private func picture(_ name: String) throws {
        let view = try XCTUnwrap(game.view.window)
        let shot = UIGraphicsImageRenderer(bounds: view.bounds).image { _ in view.drawHierarchy(in: view.bounds, afterScreenUpdates: true) }
        let attachment = XCTAttachment(image: shot)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    func test1Drives() async throws {
        try await wait("ready===true")
        let facts = try await run("[loadError,!!summit,mobile,innerWidth>innerHeight,VakeApp.platform,settings.sound].join()")
        print("PAGE", facts)
        try picture("home")
        // If the graphics stop before the first drive, the game loads once more.
        // Then press Drive again, as a player would, and say so in the log.
        try await wait("(state==='home'&&ready&&!loading&&!restarting&&(settings.touchSteer=1,settings.police=false,updateSettings(),start()),state==='drive'&&!loading)")
        print("RESTARTED", try await run("performance.getEntriesByType('navigation')[0]?.type==='reload'"))
        _ = try await run("(held.gas=1)")
        try await Task.sleep(nanoseconds: 8_000_000_000)
        print("SPEED", try await run("(race.you.v*3.6).toFixed(1)"))
        try picture("drive")
        try await wait("race.you.v>2", seconds: 20)
        _ = try await run("(held.gas=0,home(),1)")
    }

    func test2BuysAndRefunds() async throws {
        let session = try SKTestSession(configurationFileNamed: "Products")
        session.resetToDefaultState()
        session.disableDialogs = true
        session.clearTransactions()
        try await wait("ready===true")
        _ = try await run("(home(),$('garageBtn').click(),1)")
        try await wait("state==='garage'&&!loading")
        _ = try await run("(shopPick=rideById('lambo'),refreshGarage(),garageAction(),1)")
        try await wait("!$('store').hidden&&!$('storeBuy').disabled", seconds: 30)
        print("PRICE", try await run("$('storePrice').textContent"))
        try picture("shop")
        _ = try await run("($('storeBuy').click(),1)")
        try await wait("settings.owned.includes('lambo')&&settings.ride==='lambo'", seconds: 30)
        let bought = try XCTUnwrap(session.allTransactions().first)
        try session.refundTransaction(identifier: UInt(bought.identifier))
        try await wait("!settings.owned.includes('lambo')&&settings.ride==='g2'", seconds: 30)
    }

    func test3KeepsProgress() async throws {
        try await wait("ready===true")
        _ = try await run("(settings.wallet=321,save(),1)")
        try await Task.sleep(nanoseconds: 2_500_000_000)
        let text = SavedProgress().values["redline.alpine.01"] ?? ""
        XCTAssertTrue(text.contains("\"wallet\":321"), text)
    }
}
