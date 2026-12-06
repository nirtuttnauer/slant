import SwiftUI

/// Pixels drop one by one into a shallow well, like a falling-block game; when
/// the row is full it flashes and clears. Twin of the web figure `loaders/figures/StackDrop.tsx`.
public struct StackDropLoader: View {
    @Environment(\.tutnTheme) private var theme

    public init() {}

    // Drop order: the column each pixel lands in, and when it starts and lands
    // on the shared 3.2s clock (as fractions of the cycle).
    private static let drops: [(column: Double, start: Double, land: Double)] = [
        (1, 0.047, 0.141), (3, 0.1875, 0.281), (0, 0.328, 0.422), (2, 0.469, 0.5625),
    ]
    private let cell = 26.0, gap = 6.0

    public var body: some View {
        LoaderCanvas { context, size, time, reduceMotion in
            let project = Projector(center: CGPoint(x: size.width / 2, y: size.height / 2 + 12))
            // CSS: rotateX(18deg) rotateY(-24deg) on the well.
            func place(_ p: Vec3) -> Vec3 { p.rotatedY(-24).rotatedX(18) }
            func quad(_ x0: Double, _ y0: Double, _ x1: Double, _ y1: Double) -> Path {
                roundedPolygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)].map { project(place(Vec3($0.0, $0.1, 0))) }, rounding: 0.1)
            }
            let width = cell * 4 + gap * 3, height = cell * 3 + gap * 2
            let left = -width / 2, bottom = height / 2
            for wall in [quad(left - 8, -height / 2, left - 5, bottom + 6), quad(-left + 5, -height / 2, -left + 8, bottom + 6),
                         quad(left - 8, bottom + 5, -left + 8, bottom + 8)] {
                context.fill(wall, with: .color(theme.line))
            }

            let phase = cycle(time, 3.2)
            // The full row flashes between 61% and 69% of the cycle.
            let flash = phase < 0.609 || phase > 0.6875 ? 0 : (phase < 0.64 ? (phase - 0.609) / 0.031 : (0.6875 - phase) / 0.0475)
            for drop in Self.drops {
                var offset = 0.0, scaleX = 1.0, scaleY = 1.0, opacity = 1.0
                if !reduceMotion {
                    if phase < drop.start || phase >= 0.844 {
                        continue
                    } else if phase < drop.land {
                        let q = (phase - drop.start) / (drop.land - drop.start)
                        offset = -120 * (1 - q * q)
                    } else if phase < drop.land + 0.029 {
                        let q = (phase - drop.land) / 0.029
                        scaleX = 1.12 - 0.12 * q
                        scaleY = 0.84 + 0.16 * q
                    } else if phase >= 0.719 {
                        let q = (phase - 0.719) / 0.125
                        scaleX = 1 - 0.7 * q
                        scaleY = scaleX
                        opacity = 1 - q
                    }
                }
                let cx = left + drop.column * (cell + gap) + cell / 2
                // Scaled about the pixel's bottom centre, as in CSS (transform-origin 50% 100%).
                let corners = squareCorners(size: cell, slanted: true).map { (u, v) -> Vec3 in
                    place(Vec3(cx + u * scaleX, bottom + offset + (v - cell / 2) * scaleY, 0))
                }
                let path = roundedPolygon(corners.map { project($0) }, rounding: 0.26)
                context.fill(path, with: .color(theme.accent.opacity(opacity)))
                if flash > 0 { context.fill(path, with: .color(theme.text.opacity(flash * opacity))) }
            }
        }
    }
}

#Preview {
    StackDropLoader()
        .frame(width: 320, height: 260)
        .background(TUTNTheme.sage.background)
}
