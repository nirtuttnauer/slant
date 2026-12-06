import SwiftUI

/// One slanted pixel bounces on a tilted floor with squash and stretch, its
/// shadow widening as it lands. Twin of the web figure `loaders/figures/SquashBounce.tsx`.
public struct SquashBounceLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private struct Key: Sendable {
        var at: Double
        var lift: Double
        var scaleX: Double
        var scaleY: Double
        var shadow: Double
        var shadowWidth: Double
    }
    // The 1.1s bounce: falling, touching down, squashing, rebounding, rising.
    private static let keys = [
        Key(at: 0, lift: -84, scaleX: 0.94, scaleY: 1.06, shadow: 0.18, shadowWidth: 0.55),
        Key(at: 0.44, lift: 0, scaleX: 0.9, scaleY: 1.12, shadow: 0.5, shadowWidth: 1.1),
        Key(at: 0.5, lift: 0, scaleX: 1.24, scaleY: 0.74, shadow: 0.5, shadowWidth: 1.1),
        Key(at: 0.58, lift: -10, scaleX: 0.92, scaleY: 1.1, shadow: 0.42, shadowWidth: 0.95),
        Key(at: 1, lift: -84, scaleX: 0.94, scaleY: 1.06, shadow: 0.18, shadowWidth: 0.55),
    ]
    private let side = 44.0

    private static func pose(at phase: Double) -> Key {
        let next = max(1, keys.firstIndex { $0.at >= phase } ?? keys.count - 1)
        let a = keys[next - 1], b = keys[next]
        let q = (phase - a.at) / (b.at - a.at)
        // Gravity: accelerate into the floor, ease out of the squash, decelerate to the top.
        let t = switch next {
        case 1: q * q
        case 2: q
        case 3: 1 - (1 - q) * (1 - q)
        default: 1 - pow(1 - q, 3)
        }
        func mix(_ x: Double, _ y: Double) -> Double { x + (y - x) * t }
        return Key(at: phase, lift: mix(a.lift, b.lift), scaleX: mix(a.scaleX, b.scaleX), scaleY: mix(a.scaleY, b.scaleY),
                   shadow: mix(a.shadow, b.shadow), shadowWidth: mix(a.shadowWidth, b.shadowWidth))
    }

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let center = CGPoint(x: size.width / 2, y: size.height / 2)
            let project = Projector(center: center)
            let pose = reduceMotion
                ? Key(at: 0, lift: 0, scaleX: 1, scaleY: 1, shadow: 0.5, shadowWidth: 1)
                : Self.pose(at: cycle(time, 1.1))

            // The floor: a rounded plate leaning back 72° from its front edge.
            let floor = [(-80.0, -90.0), (80, -90), (80, 0), (-80, 0)].map { (x, y) -> CGPoint in
                let p = Vec3(x, y, 0).rotatedX(72)
                return project(Vec3(p.x, 90 + p.y, p.z))
            }
            let plate = roundedPolygon(floor, rounding: 0.12)
            context.fill(plate, with: .color(theme.line.opacity(0.3)))
            context.stroke(plate, with: .color(theme.line), lineWidth: 1)

            // A soft, accent-tinted shadow that widens as the pixel lands (tinted so it reads on dark themes).
            context.drawLayer { layer in
                layer.addFilter(.blur(radius: 4))
                let width = 60 * pose.shadowWidth
                layer.fill(Path(ellipseIn: CGRect(x: center.x - width / 2, y: center.y + 56, width: width, height: 14)),
                           with: .color(theme.accent.opacity(0.7 * pose.shadow)))
            }

            // The pixel, scaled about its bottom centre and lifted off the floor.
            let floorY = 64.0
            let corners = squareCorners(size: side, slanted: true).map { (u, v) -> CGPoint in
                CGPoint(x: center.x + u * pose.scaleX, y: center.y + floorY + pose.lift + (v - side / 2) * pose.scaleY)
            }
            context.fill(roundedPolygon(corners, rounding: 0.26), with: .color(theme.accent))
        }
    }
}

#Preview {
    SquashBounceLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
