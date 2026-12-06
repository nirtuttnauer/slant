import SwiftUI

// Shared geometry for the loaders: a tiny 3D vector, CSS-style rotations,
// perspective projection, and rounded polygons for drawing pixels in Canvas.
// Conventions follow CSS transforms: x right, y down, z toward the viewer.

struct Vec3: Sendable {
    var x: Double
    var y: Double
    var z: Double

    init(_ x: Double, _ y: Double, _ z: Double) {
        self.x = x
        self.y = y
        self.z = z
    }

    static func + (a: Vec3, b: Vec3) -> Vec3 { Vec3(a.x + b.x, a.y + b.y, a.z + b.z) }

    /// CSS `rotateX(angle)`.
    func rotatedX(_ degrees: Double) -> Vec3 {
        let a = degrees * .pi / 180
        return Vec3(x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a))
    }

    /// CSS `rotateY(angle)`.
    func rotatedY(_ degrees: Double) -> Vec3 {
        let a = degrees * .pi / 180
        return Vec3(x * cos(a) + z * sin(a), y, -x * sin(a) + z * cos(a))
    }

    /// CSS `rotateZ(angle)`.
    func rotatedZ(_ degrees: Double) -> Vec3 {
        let a = degrees * .pi / 180
        return Vec3(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z)
    }
}

/// Projects 3D points onto the canvas the way CSS `perspective` does.
struct Projector: Sendable {
    var center: CGPoint
    var perspective: Double = 900

    func callAsFunction(_ p: Vec3) -> CGPoint {
        let scale = perspective / max(1, perspective - p.z)
        return CGPoint(x: center.x + p.x * scale, y: center.y + p.y * scale)
    }

    func scale(at z: Double) -> Double { perspective / max(1, perspective - z) }
}

/// A polygon whose corners are cut back by `rounding` of each edge and joined
/// with curves, so a projected square still reads as a rounded pixel.
func roundedPolygon(_ points: [CGPoint], rounding: Double = 0.28) -> Path {
    var path = Path()
    guard points.count > 2 else { return path }
    func lerp(_ a: CGPoint, _ b: CGPoint, _ t: Double) -> CGPoint {
        CGPoint(x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t)
    }
    let count = points.count
    for index in 0..<count {
        let previous = points[(index + count - 1) % count], corner = points[index], next = points[(index + 1) % count]
        let start = lerp(corner, previous, rounding / 2), end = lerp(corner, next, rounding / 2)
        if index == 0 { path.move(to: start) } else { path.addLine(to: start) }
        path.addQuadCurve(to: end, control: corner)
    }
    path.closeSubpath()
    return path
}

/// The four corners of a square of `size`, centred on the origin, sheared by
/// the brand's 9° backslant when `slanted`, in the order a polygon needs.
func squareCorners(size: Double, slanted: Bool = false) -> [(Double, Double)] {
    let h = size / 2, shear = slanted ? tan(9 * Double.pi / 180) : 0
    return [(-h, -h), (h, -h), (h, h), (-h, h)].map { (u, v) in (u + v * shear, v) }
}

/// The slanted pixel drawn flat on the canvas, centred on `center`.
func flatPixel(at center: CGPoint, size: Double, slanted: Bool = true) -> Path {
    roundedPolygon(squareCorners(size: size, slanted: slanted).map { CGPoint(x: center.x + $0.0, y: center.y + $0.1) })
}

/// Where `time` falls in a repeating cycle of `period` seconds, from 0 up to 1.
/// A CSS `animation-delay` of `delay` seconds is `cycle(time - delay, period)`.
func cycle(_ time: Double, _ period: Double) -> Double {
    let phase = time.truncatingRemainder(dividingBy: period) / period
    return phase < 0 ? phase + 1 : phase
}

/// A smooth step standing in for CSS `ease-in-out` between keyframes.
func easeInOut(_ t: Double) -> Double {
    let x = min(1, max(0, t))
    return x * x * (3 - 2 * x)
}

/// The animation clock in seconds, or a fixed instant when motion is reduced,
/// so every loader can render a composed still frame.
func loaderTime(_ time: Double, reduceMotion: Bool, rest: Double = 0) -> Double {
    reduceMotion ? rest : time
}

/// A loader canvas that redraws every frame unless motion is reduced.
struct LoaderCanvas: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var draw: @MainActor (inout GraphicsContext, CGSize, Double, Bool) -> Void

    var body: some View {
        TimelineView(.animation(paused: reduceMotion)) { timeline in
            Canvas { context, size in
                draw(&context, size, timeline.date.timeIntervalSinceReferenceDate, reduceMotion)
            }
        }
        .frame(minWidth: 160, maxWidth: .infinity, minHeight: 160, maxHeight: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Loading")
    }
}
