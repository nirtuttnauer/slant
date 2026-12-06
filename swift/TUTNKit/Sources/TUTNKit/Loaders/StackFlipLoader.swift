import SwiftUI

/// Four slanted pixels stacked in depth: the front one flips over to the back
/// as the rest step forward. Twin of the web figure `loaders/figures/StackFlip.tsx`.
public struct StackFlipLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private struct Key: Sendable {
        var at: Double
        var y: Double
        var z: Double
        var turn: Double
        var opacity: Double
    }
    // The CSS keyframes of one card's 2.8s cycle; holds repeat the same values.
    private static let keys = [
        Key(at: 0, y: 0, z: 0, turn: 0, opacity: 1), Key(at: 0.04, y: 0, z: 0, turn: 0, opacity: 1),
        Key(at: 0.15, y: -60, z: 26, turn: -180, opacity: 0.9),
        Key(at: 0.25, y: -36, z: -78, turn: -360, opacity: 0.34), Key(at: 0.40, y: -36, z: -78, turn: -360, opacity: 0.34),
        Key(at: 0.50, y: -24, z: -52, turn: -360, opacity: 0.56), Key(at: 0.65, y: -24, z: -52, turn: -360, opacity: 0.56),
        Key(at: 0.75, y: -12, z: -26, turn: -360, opacity: 0.78), Key(at: 0.90, y: -12, z: -26, turn: -360, opacity: 0.78),
        Key(at: 1, y: 0, z: 0, turn: -360, opacity: 1),
    ]
    // Resting depth of each card when motion is reduced.
    private static let rest = [0.0, 3, 2, 1]
    private let side = 64.0

    private static func pose(at phase: Double) -> Key {
        let next = keys.firstIndex { $0.at >= phase } ?? keys.count - 1
        guard next > 0 else { return keys[0] }
        let a = keys[next - 1], b = keys[next]
        let t = easeInOut((phase - a.at) / max(0.0001, b.at - a.at))
        func mix(_ x: Double, _ y: Double) -> Double { x + (y - x) * t }
        return Key(at: phase, y: mix(a.y, b.y), z: mix(a.z, b.z), turn: mix(a.turn, b.turn), opacity: mix(a.opacity, b.opacity))
    }

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2 + 18))
            // CSS: rotateX(32deg) rotateY(-24deg) on the stack.
            func place(_ p: Vec3) -> Vec3 { p.rotatedY(-24).rotatedX(32) }
            var cards: [(depth: Double, path: Path, opacity: Double)] = []

            for k in 0..<4 {
                // A quarter cycle apart: one card flips while the others step forward.
                let pose = reduceMotion
                    ? Key(at: 0, y: -12 * Self.rest[k], z: -26 * Self.rest[k], turn: 0, opacity: 1 - 0.22 * Self.rest[k])
                    : Self.pose(at: cycle(time + Double(k) * 0.7, 2.8))
                // translate3d(0, y, z) rotateX(turn), around the card's centre.
                let corners = squareCorners(size: side, slanted: true).map {
                    place(Vec3($0.0, $0.1, 0).rotatedX(pose.turn) + Vec3(0, pose.y, pose.z))
                }
                let depth = corners.map(\.z).reduce(0, +) / 4
                cards.append((depth, roundedPolygon(corners.map { project($0) }, rounding: 0.26), pose.opacity))
            }
            for card in cards.sorted(by: { $0.depth < $1.depth }) {
                context.fill(card.path, with: .color(theme.accent.opacity(card.opacity)))
            }
        }
    }
}

#Preview {
    StackFlipLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
