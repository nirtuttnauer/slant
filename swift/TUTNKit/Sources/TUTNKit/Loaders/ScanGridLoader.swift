import SwiftUI

/// A bar sweeps across a tilted 8 × 8 grid, and each row lifts and lights as
/// it passes. Twin of the web figure `loaders/figures/ScanGrid.tsx`.
public struct ScanGridLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private let count = 8, pitch = 20.0, tile = 15.0

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2 + 10))
            // CSS: rotateX(58deg) rotateZ(-28deg) on the plane.
            func place(_ p: Vec3) -> Vec3 { p.rotatedZ(-28).rotatedX(58) }
            let half = Double(count) * pitch / 2
            var shapes: [(depth: Double, path: Path, color: Color)] = []

            for index in 0..<(count * count) {
                let x = Double(index % count), y = Double(index / count)
                let cx = x * pitch + tile / 2 - half, cy = y * pitch + tile / 2 - half
                // Rows light 0.12s apart, matching the bar; at rest the bar sits on row 3.
                let phase = cycle(time - y * 0.12, 2.6)
                let glow = reduceMotion ? max(0, 1 - abs(y - 3) * 0.5) : (phase < 0.3 ? 1 - easeInOut(phase / 0.3) : 0)
                for (z, color) in [(0.0, theme.line), (14 * glow, theme.accent.opacity(0.22 + 0.78 * glow))] {
                    let corners = squareCorners(size: tile).map { place(Vec3(cx + $0.0, cy + $0.1, z)) }
                    shapes.append((corners.map(\.z).reduce(0, +) / 4, roundedPolygon(corners.map { project($0) }), color))
                }
            }

            // The bar crosses all eight rows in 0.96s, then fades out until the next sweep.
            let sweep = cycle(time, 2.6)
            let row = reduceMotion ? 3.5 : (sweep < 0.369 ? 0.5 + 8 * sweep / 0.369 : 8.5)
            let barOpacity = reduceMotion || sweep < 0.369 ? 0.9 : max(0, 0.9 * (1 - (sweep - 0.369) / 0.051))
            if barOpacity > 0 {
                let y = row * pitch - half
                let corners = [(-half - 10, y - 2), (half + 10, y - 2), (half + 10, y + 2), (-half - 10, y + 2)].map { place(Vec3($0.0, $0.1, 16)) }
                let glowCorners = [(-half - 10, y - 7), (half + 10, y - 7), (half + 10, y + 7), (-half - 10, y + 7)].map { place(Vec3($0.0, $0.1, 16)) }
                let depth = corners.map(\.z).reduce(0, +) / 4
                shapes.append((depth, roundedPolygon(glowCorners.map { project($0) }, rounding: 0.5), theme.accent.opacity(barOpacity * 0.25)))
                shapes.append((depth + 0.01, roundedPolygon(corners.map { project($0) }, rounding: 0.5), theme.accent.opacity(barOpacity)))
            }
            for shape in shapes.sorted(by: { $0.depth < $1.depth }) {
                context.fill(shape.path, with: .color(shape.color))
            }
        }
    }
}

#Preview {
    ScanGridLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
