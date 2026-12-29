import StoreKit

/// The two premium vehicles. Create both in App Store Connect as
/// non-consumable products named <bundle id>.furia and <bundle id>.twinstorm.
@MainActor
final class Shop {
    /// Game id to the last part of the product id.
    private static let items = ["lambo": "furia", "dualtron": "twinstorm"]
    private static let prefix = (Bundle.main.bundleIdentifier ?? "") + "."

    var changed: () -> Void = { }
    private var products: [String: Product] = [:]
    private var updates: Task<Void, Never>?

    init() { listen() }

    deinit { updates?.cancel() }

    /// Approvals, refunds and purchases made on another device.
    private func listen() {
        updates = Task { [weak self] in
            for await update in Transaction.updates {
                if case .verified(let transaction) = update { await transaction.finish() }
                self?.changed()
            }
        }
    }

    private static func gameID(_ productID: String) -> String? {
        items.first { prefix + $0.value == productID }?.key
    }

    func prices() async -> [String: String] {
        if products.isEmpty, let found = try? await Product.products(for: Self.items.values.map { Self.prefix + $0 }) {
            for product in found { if let id = Self.gameID(product.id) { products[id] = product } }
        }
        return products.mapValues(\.displayPrice)
    }

    func owned() async -> [String] {
        var ids: [String] = []
        for await entitlement in Transaction.currentEntitlements {
            if case .verified(let transaction) = entitlement, transaction.revocationDate == nil,
               let id = Self.gameID(transaction.productID) { ids.append(id) }
        }
        return ids.sorted()
    }

    /// Returns bought, cancelled, pending or failed.
    func buy(_ id: String) async -> String {
        _ = await prices()
        guard let product = products[id] else { return "failed" }
        do {
            switch try await product.purchase() {
            case .success(.verified(let transaction)):
                await transaction.finish()
                changed()
                return "bought"
            case .success(.unverified): return "failed"
            case .userCancelled: return "cancelled"
            case .pending: return "pending"
            @unknown default: return "failed"
            }
        } catch { return "failed" }
    }

    func restore() async -> String {
        do { try await AppStore.sync() } catch StoreKitError.userCancelled { return "cancelled" } catch { return "failed" }
        return await owned().isEmpty ? "nothing" : "restored"
    }
}
