import SwiftUI

/// A bright head sweeps around a tilted ring of slanted pixels, lifting each
/// one as it passes. Twin of the web figure `loaders/figures/PixelRing.tsx`.
public struct PixelRingLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private let count = 12, radius = 64.0, pixel = 16.0

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2))
            // CSS: rotateX(52deg) on the ring.
            func place(_ p: Vec3) -> Vec3 { p.rotatedX(52) }
            var outline = Path()
            for step in 0...64 {
                let a = Double(step) / 64 * 2 * .pi
                let point = project(place(Vec3(radius * cos(a), radius * sin(a), 0)))
                if step == 0 { outline.move(to: point) } else { outline.addLine(to: point) }
            }
            context.stroke(outline, with: .color(theme.line), lineWidth: 1)

            var pixels: [(depth: Double, path: Path, opacity: Double)] = []
            for i in 0..<count {
                // Each pixel trails the one before by a twelfth of the 1.2s sweep.
                let phase = cycle(time - Double(i) * 0.1, 1.2)
                let glow = reduceMotion ? 1 - Double(i) / Double(count) : (phase < 0.7 ? 1 - phase / 0.7 : 0)
                let scale = 0.8 + 0.35 * glow, lift = 16 * glow
                let angle = Double(i) * (2 * .pi / Double(count))
                // rotate(angle) translateX(radius), then translateZ(lift) skewX(9deg) scale(…).
                let corners = squareCorners(size: pixel, slanted: true).map { (u, v) -> Vec3 in
                    let x = u * scale + radius, y = v * scale
                    return place(Vec3(x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), lift))
                }
                let depth = corners.map(\.z).reduce(0, +) / 4
                pixels.append((depth, roundedPolygon(corners.map { project($0) }), 0.18 + 0.82 * glow))
            }
            for pixel in pixels.sorted(by: { $0.depth < $1.depth }) {
                context.fill(pixel.path, with: .color(theme.accent.opacity(pixel.opacity)))
            }
        }
    }
}

#Preview {
    PixelRingLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
