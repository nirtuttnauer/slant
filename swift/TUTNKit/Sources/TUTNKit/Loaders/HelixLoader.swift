import SwiftUI

/// Two strands of pixels twist around a column of faint rungs as it turns.
/// Twin of the web figure `loaders/figures/Helix.tsx`.
public struct HelixLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    private let levels = 18, pitch = 11.0, radius = 38.0, pixel = 9.0

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let t = loaderTime(time, reduceMotion: reduceMotion)
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2))
            let spin = reduceMotion ? 20 : cycle(t, 6) * 360
            // CSS: rotateZ(-14deg) rotateY(spin) — the column spins, tipped slightly.
            func place(_ p: Vec3) -> Vec3 { p.rotatedY(spin).rotatedZ(-14) }
            var shapes: [(depth: Double, draw: (inout GraphicsContext) -> Void)] = []

            for level in 0..<levels {
                let y = (Double(level) - Double(levels - 1) / 2) * pitch
                let twist = Double(level) * 21
                let left = place(Vec3(-radius, y, 0).rotatedY(twist)), right = place(Vec3(radius, y, 0).rotatedY(twist))
                let rung = Path { path in
                    path.move(to: project(left))
                    path.addLine(to: project(right))
                }
                let line = theme.line
                shapes.append(((left.z + right.z) / 2 - 0.1, { $0.stroke(rung, with: .color(line), lineWidth: 2) }))
                for (point, color) in [(left, theme.accent), (right, theme.muted)] {
                    let shape = flatPixel(at: project(point), size: pixel * project.scale(at: point.z), slanted: false)
                    shapes.append((point.z, { $0.fill(shape, with: .color(color)) }))
                }
            }
            for shape in shapes.sorted(by: { $0.depth < $1.depth }) {
                shape.draw(&context)
            }
        }
    }
}

#Preview {
    HelixLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
