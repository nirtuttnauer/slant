import SwiftUI

/// Slanted pixels circle a centre pixel on three rings set 60° apart, each at
/// its own speed; the middle ring turns the other way. Twin of `loaders/figures/PixelOrbit.tsx`.
public struct PixelOrbitLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private struct Ring: Sendable {
        var tiltZ: Double
        var duration: Double
        var reverse: Bool
        var tone: Int
    }
    private static let rings = [
        Ring(tiltZ: 0, duration: 6, reverse: false, tone: 0),
        Ring(tiltZ: 60, duration: 9, reverse: true, tone: 1),
        Ring(tiltZ: -60, duration: 13, reverse: false, tone: 2),
    ]
    private let radius = 96.0, pixel = 14.0, perRing = 6

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let t = loaderTime(time, reduceMotion: reduceMotion)
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2))
            let tones = [theme.accent, theme.muted, theme.accent.opacity(0.5)]
            var shapes: [(depth: Double, path: Path, color: Color)] = []

            for ring in Self.rings {
                // CSS: rotateZ(tilt) rotateX(70deg) — each ring leans back, then turns about the view axis.
                func place(_ p: Vec3) -> Vec3 { p.rotatedX(70).rotatedZ(ring.tiltZ) }
                var outline = Path()
                for step in 0...64 {
                    let a = Double(step) / 64 * 2 * .pi
                    let point = project(place(Vec3(radius * cos(a), radius * sin(a), 0)))
                    if step == 0 { outline.move(to: point) } else { outline.addLine(to: point) }
                }
                context.stroke(outline, with: .color(theme.line), lineWidth: 1)

                let spin = cycle(t, ring.duration) * 360 * (ring.reverse ? -1 : 1)
                for k in 0..<perRing {
                    let angle = (360 / Double(perRing) * Double(k) + spin) * .pi / 180
                    // rotate(angle) translateX(radius) skewX(9deg), within the ring's plane.
                    let corners = squareCorners(size: pixel, slanted: true).map { (u, v) -> Vec3 in
                        let x = u + radius
                        return place(Vec3(x * cos(angle) - v * sin(angle), x * sin(angle) + v * cos(angle), 0))
                    }
                    let depth = corners.map(\.z).reduce(0, +) / 4
                    shapes.append((depth, roundedPolygon(corners.map { project($0) }), tones[ring.tone]))
                }
            }
            shapes.append((0, flatPixel(at: project(Vec3(0, 0, 0)), size: 24), theme.accent))
            for shape in shapes.sorted(by: { $0.depth < $1.depth }) {
                context.fill(shape.path, with: .color(shape.color))
            }
        }
    }
}

#Preview {
    PixelOrbitLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
