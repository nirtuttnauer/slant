import SwiftUI

/// A 7 × 7 field of pixels on an isometric plane rises and falls on a wave
/// that travels out from the centre. Twin of the web figure `loaders/figures/WaveGrid.tsx`.
public struct WaveGridLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private let count = 7, pitch = 24.0, tile = 19.0

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2 + 14))
            // CSS: rotateX(58deg) rotateZ(45deg) — the plane turns, then leans back.
            func place(_ p: Vec3) -> Vec3 { p.rotatedZ(45).rotatedX(58) }
            let centre = Double(count - 1) / 2
            var quads: [(depth: Double, path: Path, color: Color)] = []

            for index in 0..<(count * count) {
                let x = Double(index % count), y = Double(index / count)
                let distance = hypot(x - centre, y - centre)
                let cx = (x - centre) * pitch, cy = (y - centre) * pitch
                // The wave lags with distance, so it travels outward; at rest it holds one frame.
                let phase = cycle(time - distance * 0.22, 2.4)
                let wave = phase < 0.5 ? easeInOut(phase / 0.5) : 1 - easeInOut((phase - 0.5) / 0.5)
                let lift = reduceMotion ? (cos(distance * 1.1) + 1) * 11 : wave * 30
                let opacity = reduceMotion ? 0.8 : 0.38 + 0.62 * wave
                for (z, color) in [(0.0, theme.line), (lift, theme.accent.opacity(opacity))] {
                    let corners = squareCorners(size: tile).map { place(Vec3(cx + $0.0, cy + $0.1, z)) }
                    let depth = corners.map(\.z).reduce(0, +) / 4
                    quads.append((depth, roundedPolygon(corners.map { project($0) }), color))
                }
            }
            // Paint far to near.
            for quad in quads.sorted(by: { $0.depth < $1.depth }) {
                context.fill(quad.path, with: .color(quad.color))
            }
        }
    }
}

#Preview {
    WaveGridLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
