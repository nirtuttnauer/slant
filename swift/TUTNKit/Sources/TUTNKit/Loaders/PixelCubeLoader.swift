import SwiftUI

/// Six faces of rounded pixels fold into a cube that turns while its pixels
/// pulse in sequence. Twin of the web figure `loaders/figures/PixelCube.tsx`.
public struct PixelCubeLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    // Face orientations, as CSS rotations applied before pushing out by half a side.
    private static let faces: [(x: Double, y: Double)] = [(0, 0), (0, 180), (0, 90), (0, -90), (90, 0), (-90, 0)]
    private let side = 104.0, gap = 5.0

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let t = loaderTime(time, reduceMotion: reduceMotion)
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2))
            let turn = 36 + cycle(t, 9) * 360
            // CSS: rotateX(-24deg) rotateY(turn) — the rightmost rotation applies first.
            func place(_ p: Vec3) -> Vec3 { p.rotatedY(turn).rotatedX(-24) }
            let half = side / 2, cell = (side - gap * 4) / 3

            for face in Self.faces {
                func toCube(_ u: Double, _ v: Double, _ w: Double = 0) -> Vec3 {
                    place(Vec3(u, v, half + w).rotatedY(face.y).rotatedX(face.x))
                }
                // Draw only faces turned toward the viewer, so the cube reads as solid.
                let normal = place(Vec3(0, 0, 1).rotatedY(face.y).rotatedX(face.x))
                guard normal.z > 0.02 else { continue }
                let outline = roundedPolygon([(-half, -half), (half, -half), (half, half), (-half, half)].map { project(toCube($0.0, $0.1)) }, rounding: 0.2)
                context.fill(outline, with: .color(theme.accent.opacity(0.06)))
                context.stroke(outline, with: .color(theme.accent.opacity(0.24)), lineWidth: 1)
                for p in 0..<9 {
                    let column = Double(p % 3), row = Double(p / 3)
                    let cx = -half + gap + cell / 2 + column * (cell + gap)
                    let cy = -half + gap + cell / 2 + row * (cell + gap)
                    let corners = squareCorners(size: cell).map { project(toCube(cx + $0.0, cy + $0.1)) }
                    // Each pixel pulses on a 2.7s cycle, 0.3s after the one before.
                    let phase = cycle(t - Double(p) * 0.3, 2.7)
                    let glow = reduceMotion ? 0.3 + Double(p) * 0.06 : (phase < 0.4 ? easeInOut(phase / 0.4) : 1 - easeInOut((phase - 0.4) / 0.6))
                    context.fill(roundedPolygon(corners), with: .color(theme.accent.opacity(0.26 + 0.74 * glow)))
                }
            }
        }
    }
}

#Preview {
    PixelCubeLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
