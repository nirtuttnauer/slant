import SwiftUI

/// Slant's icon pack for SwiftUI: the same names as the React icons
/// (`ChevronDownIcon` is `.chevronDown`), each drawn with the SF Symbol that
/// carries its meaning, so it takes Dynamic Type, weights and variants, and
/// leaned back 9° like the React set. Each case is a view: `SlantIcon.search`,
/// or `SlantIcon.search.upright` for the plain symbol, as React's `upright` prop draws it.
/// The Slant docs read the cases below for their React ↔ SwiftUI table, and
/// `npm test` checks they match `packages/slant/src/icons.tsx` one for one.
public enum SlantIcon: String, CaseIterable, Sendable {
    // Arrows and chevrons
    case chevronUp = "chevron.up"
    case chevronDown = "chevron.down"
    case chevronLeft = "chevron.left"
    case chevronRight = "chevron.right"
    case arrowUp = "arrow.up"
    case arrowDown = "arrow.down"
    case arrowLeft = "arrow.left"
    case arrowRight = "arrow.right"
    case arrowUpRight = "arrow.up.right"
    case arrowUpDown = "arrow.up.arrow.down"
    case sortAZ = "arrow.up.and.down.text.horizontal"
    case cornerDownLeft = "arrow.turn.down.left"
    case externalLink = "arrow.up.right.square"

    // Actions
    case check = "checkmark"
    case checkCheck = "checklist"
    case x = "xmark"
    case plus = "plus"
    case minus = "minus"
    case search = "magnifyingglass"
    case filter = "line.3.horizontal.decrease"
    case copy = "doc.on.doc"
    case pencil = "pencil"
    case trash = "trash"
    case download = "square.and.arrow.down"
    case upload = "square.and.arrow.up"
    case send = "paperplane"
    case link = "link"
    case undo = "arrow.counterclockwise"
    case refresh = "arrow.triangle.2.circlepath"
    case more = "ellipsis"
    case logOut = "rectangle.portrait.and.arrow.right"

    // Status
    case circle = "circle"
    case circleCheck = "checkmark.circle"
    case circleX = "xmark.circle"
    case circleAlert = "exclamationmark.circle"
    case info = "info.circle"
    case triangleAlert = "exclamationmark.triangle"
    case clock = "clock"
    case bell = "bell"
    case lock = "lock"
    case eye = "eye"
    case eyeOff = "eye.slash"
    case star = "star"
    case heart = "heart"

    // Files and work
    case file = "doc"
    case fileText = "doc.text"
    case folder = "folder"
    case image = "photo"
    case paperclip = "paperclip"
    case inbox = "tray"
    case layers = "square.stack.3d.up"
    case calendar = "calendar"
    case tag = "tag"
    case code = "chevron.left.forwardslash.chevron.right"
    case terminal = "terminal"
    case gitBranch = "arrow.triangle.branch"
    case gitPullRequest = "arrow.triangle.pull"
    case command = "command"

    // People and messages
    case user = "person"
    case userPlus = "person.badge.plus"
    case users = "person.2"
    case message = "bubble.left"
    case mail = "envelope"

    // Layout, media and theme
    case home = "house"
    case menu = "line.3.horizontal"
    case list = "list.bullet"
    case grid = "square.grid.2x2"
    case sidebar = "sidebar.left"
    case settings = "slider.horizontal.3"
    case hash = "number"
    case globe = "globe"
    case play = "play"
    case pause = "pause"
    case sun = "sun.max"
    case moon = "moon"
    case monitor = "display"
    case sparkles = "sparkles"
    case stop = "stop.fill"
    case thumbsUp = "hand.thumbsup"
    case thumbsDown = "hand.thumbsdown"

    // Text formatting
    case bold = "bold"
    case italic = "italic"
    case listOrdered = "list.number"
    case quote = "quote.opening"
    case wrapText = "return"

    /// The SF Symbol drawn for this icon.
    public var systemName: String { rawValue }
}

extension SlantIcon: View {
    /// The symbol, slanted. Size it with `.font`; beside text, hide it with `.accessibilityHidden(true)`.
    public var body: some View {
        upright.tutnSlanted()
    }

    /// The symbol without the lean, as a plain `Image`: `SlantIcon.search.upright`.
    public var upright: Image {
        Image(systemName: systemName)
    }
}
