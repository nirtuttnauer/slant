import SwiftUI

/// An editor workbench: a small agent run drawn as a graph (Prompt → Plan →
/// Search and Edit → Review → Ship), with a tool row floating over the canvas,
/// an inspector for the selected node beside it and the run's tracks under it.
/// Tap a node or its clip to select it, drag a node to move it, drag the canvas
/// to pan, and drag the playhead to scrub. With the canvas focused, the arrow
/// keys move the selected node; with the ruler focused, they move the playhead.
/// On a narrow width the inspector stacks under the canvas.
public struct EditorWorkbench: View {
    enum Tool: String, CaseIterable, Identifiable {
        case select = "Select", pan = "Pan", connect = "Connect"
        var id: Self { self }

        /// The SF Symbol drawn for the tool, leaned back like `SlantIcon`.
        var symbol: String {
            switch self {
            case .select: "cursorarrow"
            case .pan: "hand.raised"
            case .connect: SlantIcon.link.systemName
            }
        }
    }

    enum Tone: String, CaseIterable, Identifiable {
        case neutral = "Neutral", accent = "Accent", success = "Success", warning = "Warning"
        var id: Self { self }
    }

    struct Node: Identifiable {
        let id: String
        var name: String
        var tone: Tone
        /// The node's centre on the canvas, in points at 100%.
        var position: CGPoint
        /// Its clip on the run's timeline, in seconds.
        let start: Double
        let length: Double

        var label: String { name.isEmpty ? "Untitled" : name }
    }

    struct Link: Identifiable {
        let from: String
        let to: String
        var dashed = false
        /// Dashes that travel from `from` to `to`, still under Reduce Motion.
        var animated = false
        var id: String { "\(from)→\(to)" }
    }

    private enum Side { case top, bottom, left, right }

    private static let nodeSize = CGSize(width: 84, height: 30)
    private static let canvasHeight: CGFloat = 270
    /// The band at the top of the canvas the floating toolbar covers.
    private static let toolbarInset: CGFloat = 44
    private static let duration: Double = 60
    private static let labelWidth: CGFloat = 72
    private static let rulerHeight: CGFloat = 22
    private static let rowHeight: CGFloat = 22
    private static var space: NamedCoordinateSpace { .named("editor.canvas") }

    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var toolPill
    @Namespace private var tonePill
    @FocusState private var nameFocused: Bool
    @State private var nodes = [
        Node(id: "prompt", name: "Prompt", tone: .neutral, position: CGPoint(x: 70, y: 30), start: 0, length: 6),
        Node(id: "plan", name: "Plan", tone: .accent, position: CGPoint(x: 210, y: 30), start: 6, length: 10),
        Node(id: "search", name: "Search", tone: .success, position: CGPoint(x: 70, y: 100), start: 16, length: 18),
        Node(id: "edit", name: "Edit", tone: .success, position: CGPoint(x: 210, y: 100), start: 18, length: 22),
        Node(id: "review", name: "Review", tone: .warning, position: CGPoint(x: 70, y: 170), start: 40, length: 12),
        Node(id: "ship", name: "Ship", tone: .neutral, position: CGPoint(x: 210, y: 170), start: 52, length: 8),
    ]
    @State private var links = [
        Link(from: "prompt", to: "plan"),
        Link(from: "plan", to: "search"),
        Link(from: "plan", to: "edit", animated: true),
        Link(from: "search", to: "review"),
        Link(from: "edit", to: "review"),
        Link(from: "review", to: "ship", dashed: true),
    ]
    @State private var selected = "plan"
    @State private var tool = Tool.select
    @State private var linkFrom: String?
    @State private var note = ""
    @State private var time: Double = 12
    @State private var pan = CGSize.zero
    @State private var zoom: CGFloat = 1
    @State private var canvasSize = CGSize.zero
    /// The canvas refits when it resizes until the user pans it.
    @State private var autoFit = true
    @State private var panOrigin: CGSize?
    @State private var dragOrigin: CGPoint?
    @State private var wide = false

    public init() {}

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        let layout = wide ? AnyLayout(HStackLayout(alignment: .top, spacing: 0)) : AnyLayout(VStackLayout(spacing: 0))
        VStack(spacing: 0) {
            layout {
                canvasArea
                inspector
                    .frame(width: wide ? 200 : nil)
                    .frame(minHeight: wide ? Self.canvasHeight : nil, alignment: .top)
                    .overlay(alignment: wide ? .leading : .top) { WorkspaceRule(vertical: wide) }
            }
            WorkspaceRule()
            tracksStrip
            WorkspaceRule()
            statusLine
        }
        .background(theme.background)
        .clipShape(shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        .background {
            GeometryReader { proxy in
                Color.clear
                    .onAppear { wide = proxy.size.width >= 560 }
                    .onChange(of: proxy.size.width) { _, width in wide = width >= 560 }
            }
        }
    }

    // MARK: - Canvas

    private var canvasArea: some View {
        GeometryReader { proxy in
            ZStack(alignment: .topLeading) {
                dotGrid
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance: 2).onChanged { panBy($0.translation) }.onEnded { _ in panOrigin = nil })
                    .onTapGesture { linkFrom = nil }
                world(size: proxy.size)
            }
            .onAppear {
                canvasSize = proxy.size
                fit(in: proxy.size, animated: false)
            }
            .onChange(of: proxy.size) { _, size in
                canvasSize = size
                if autoFit { fit(in: size, animated: false) }
            }
        }
        .frame(height: Self.canvasHeight)
        .coordinateSpace(Self.space)
        .clipped()
        .overlay(alignment: .top) { toolbar.padding(.top, 8) }
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow]) { press in
            let step: CGFloat = press.modifiers.contains(.shift) ? 50 : 10
            switch press.key {
            case .leftArrow: move(selected, by: CGSize(width: -step, height: 0))
            case .rightArrow: move(selected, by: CGSize(width: step, height: 0))
            case .upArrow: move(selected, by: CGSize(width: 0, height: -step))
            default: move(selected, by: CGSize(width: 0, height: step))
            }
            return .handled
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Agent run")
    }

    /// A grid of tiny slanted pixels that moves and scales with the view.
    private var dotGrid: some View {
        let color = theme.lineStrong
        let step = 18 * zoom
        let size = max(1.5, 2.5 * zoom)
        let origin = pan
        return Canvas { context, canvas in
            let startX = origin.width.truncatingRemainder(dividingBy: step) - step
            let startY = origin.height.truncatingRemainder(dividingBy: step) - step
            for x in stride(from: startX, through: canvas.width + step, by: step) {
                for y in stride(from: startY, through: canvas.height + step, by: step) {
                    context.fill(flatPixel(at: CGPoint(x: x, y: y), size: size), with: .color(color))
                }
            }
        }
        .accessibilityHidden(true)
    }

    /// The links and nodes, in canvas points, scaled by the zoom and moved by the pan.
    private func world(size: CGSize) -> some View {
        ZStack(alignment: .topLeading) {
            ForEach(links) { linkView($0) }
                .allowsHitTesting(false)
            ForEach(nodes) { node in
                nodeView(node).position(node.position)
            }
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
        .scaleEffect(zoom, anchor: .topLeading)
        .offset(pan)
    }

    @ViewBuilder private func linkView(_ link: Link) -> some View {
        if let path = curve(for: link) {
            if link.animated {
                let color = theme.accent
                TimelineView(.animation(minimumInterval: 1 / 30, paused: reduceMotion)) { context in
                    let travelled = reduceMotion ? 0 : context.date.timeIntervalSinceReferenceDate * 18
                    path.stroke(color, style: StrokeStyle(lineWidth: 1.5, lineCap: .round, dash: [5, 4],
                                                          dashPhase: -CGFloat(travelled.truncatingRemainder(dividingBy: 9))))
                }
            } else {
                path.stroke(theme.lineStrong, style: StrokeStyle(lineWidth: 1.5, lineCap: .round, dash: link.dashed ? [4, 4] : []))
            }
        }
        // The links are drawn, not read: each node's label names where it leads.
    }

    private func nodeView(_ node: Node) -> some View {
        let isSelected = node.id == selected
        let isSource = node.id == linkFrom
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        let used = ports(of: node.id)
        let border = isSelected || isSource ? theme.accent : theme.line
        return HStack(spacing: 7) {
            SlantedPixel(size: 7, color: color(node.tone))
            Text(node.label)
                .font(.system(size: 12, weight: .medium))
                .lineLimit(1)
        }
        .padding(.horizontal, 10)
        .frame(width: Self.nodeSize.width, height: Self.nodeSize.height)
        .foregroundStyle(theme.text)
        .background(theme.surface, in: shape)
        .overlay(shape.strokeBorder(border, style: StrokeStyle(lineWidth: isSelected ? 1.5 : 1, dash: isSource && !isSelected ? [3, 2] : [])))
        .background { shape.inset(by: -3.5).fill(isSelected ? theme.accentSoft : .clear) }
        .overlay(alignment: .top) { port(used.contains(.top), isSelected).offset(y: -3.5) }
        .overlay(alignment: .bottom) { port(used.contains(.bottom), isSelected).offset(y: 3.5) }
        .overlay(alignment: .leading) { port(used.contains(.left), isSelected).offset(x: -3.5) }
        .overlay(alignment: .trailing) { port(used.contains(.right), isSelected).offset(x: 3.5) }
        .contentShape(shape)
        .onTapGesture { tap(node.id) }
        .gesture(nodeDrag(node.id))
        .animation(reduceMotion ? nil : .snappy(duration: 0.18), value: isSelected)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spokenName(of: node))
        .accessibilityValue("\(node.tone.rawValue), at \(Int(node.position.x)), \(Int(node.position.y))")
        .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction { tap(node.id) }
        .accessibilityActions {
            Button("Move left") { move(node.id, by: CGSize(width: -10, height: 0)) }
            Button("Move right") { move(node.id, by: CGSize(width: 10, height: 0)) }
            Button("Move up") { move(node.id, by: CGSize(width: 0, height: -10)) }
            Button("Move down") { move(node.id, by: CGSize(width: 0, height: 10)) }
        }
    }

    /// A port: a slanted pixel on the side a link leaves or enters by.
    @ViewBuilder private func port(_ shown: Bool, _ selected: Bool) -> some View {
        if shown {
            SlantedPixel(size: 7, color: selected ? theme.accent : theme.muted)
                .accessibilityHidden(true)
        }
    }

    private func nodeDrag(_ id: String) -> some Gesture {
        DragGesture(minimumDistance: 3, coordinateSpace: Self.space)
            .onChanged { drag in
                if tool == .pan {
                    panBy(drag.translation)
                    return
                }
                guard let index = nodes.firstIndex(where: { $0.id == id }) else { return }
                let origin = dragOrigin ?? nodes[index].position
                if dragOrigin == nil {
                    dragOrigin = origin
                    linkFrom = nil
                    select(id)
                }
                nodes[index].position = CGPoint(x: (origin.x + drag.translation.width / zoom).rounded(),
                                                y: (origin.y + drag.translation.height / zoom).rounded())
            }
            .onEnded { _ in
                dragOrigin = nil
                panOrigin = nil
            }
    }

    // MARK: - Toolbar

    private var toolbar: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius + 2, style: .continuous)
        let pill = RoundedRectangle(cornerRadius: max(theme.smallRadius - 1, 2), style: .continuous)
        return HStack(spacing: 2) {
            HStack(spacing: 2) {
                ForEach(Tool.allCases) { item in
                    let chosen = tool == item
                    Button { choose(item) } label: {
                        Image(systemName: item.symbol)
                            .tutnSlanted()
                            .font(.system(size: 13, weight: .medium))
                            .foregroundStyle(chosen ? theme.accent : theme.muted)
                            .frame(width: 30, height: 28)
                            .background {
                                if chosen {
                                    pill.fill(theme.accentSoft).matchedGeometryEffect(id: "tool", in: toolPill)
                                }
                            }
                            .contentShape(pill)
                    }
                    .buttonStyle(.plain)
                    .help(item.rawValue)
                    .accessibilityLabel(item.rawValue)
                    .accessibilityAddTraits(chosen ? .isSelected : [])
                }
            }
            .focusable()
            .onKeyPress(keys: [.leftArrow, .rightArrow]) { press in
                let all = Tool.allCases
                guard let index = all.firstIndex(of: tool) else { return .ignored }
                choose(all[(index + (press.key == .rightArrow ? 1 : all.count - 1)) % all.count])
                return .handled
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Tools")
            Rectangle().fill(theme.line).frame(width: 1, height: 18).padding(.horizontal, 4)
            Button { fit(in: canvasSize, animated: true) } label: {
                HStack(spacing: 5) {
                    Image(systemName: "arrow.up.left.and.arrow.down.right").tutnSlanted()
                    Text("Fit")
                }
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(theme.text)
                .padding(.horizontal, 8)
                .frame(height: 28)
                .contentShape(pill)
            }
            .buttonStyle(.plain)
            .help("Fit the run in view")
            .accessibilityLabel("Fit the run in view")
            Text("\(Int((zoom * 100).rounded()))%")
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(theme.muted)
                .padding(.trailing, 6)
                .accessibilityLabel("Zoom \(Int((zoom * 100).rounded())) percent")
        }
        .padding(3)
        .background(theme.surface, in: shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        .shadow(color: theme.shadow.opacity(theme.shadowOpacity * 0.5), radius: 10, y: 4)
    }

    // MARK: - Inspector

    private var inspector: some View {
        let index = selectedIndex
        let node = nodes[index]
        return VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 8) {
                Text("NODE")
                    .font(.system(size: 11, weight: .medium, design: .monospaced))
                    .tracking(1.1)
                    .foregroundStyle(theme.muted)
                Spacer(minLength: 0)
                WorkspaceCount("\(index + 1) of \(nodes.count)")
            }
            .accessibilityElement(children: .combine)
            field("Name") {
                TextField("Name", text: $nodes[index].name)
                    .textFieldStyle(.plain)
                    .font(.system(size: 13))
                    .focused($nameFocused)
                    .workspaceField(focused: nameFocused, minHeight: 30)
                    .accessibilityLabel("Node name")
            }
            field("Tone", value: node.tone.rawValue) { tonePicker(index) }
            field("Position") {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 8) { nudges(index) }
                    VStack(alignment: .leading, spacing: 6) { nudges(index) }
                }
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Inspector")
    }

    private func field<Content: View>(_ title: String, value: String? = nil, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 8) {
                Text(title).foregroundStyle(theme.muted)
                Spacer(minLength: 0)
                if let value { Text(value) }
            }
            .font(.system(size: 12))
            // Each control below carries its own label.
            .accessibilityHidden(true)
            content()
        }
    }

    /// The tone as a segmented control of slanted pixels; the name sits above it.
    private func tonePicker(_ index: Int) -> some View {
        let outer = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let inner = RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 2), style: .continuous)
        let current = nodes[index].tone
        return HStack(spacing: 0) {
            ForEach(Tone.allCases) { tone in
                Button {
                    withAnimation(reduceMotion ? nil : .snappy(duration: 0.2)) { nodes[index].tone = tone }
                } label: {
                    SlantedPixel(size: 9, color: color(tone))
                        .frame(maxWidth: .infinity, minHeight: 26)
                        .background {
                            if current == tone {
                                inner.fill(theme.surfaceRaised)
                                    .overlay(inner.strokeBorder(theme.lineStrong))
                                    .matchedGeometryEffect(id: "tone", in: tonePill)
                            }
                        }
                        .contentShape(inner)
                }
                .buttonStyle(.plain)
                .help(tone.rawValue)
                .accessibilityLabel(tone.rawValue)
                .accessibilityAddTraits(current == tone ? .isSelected : [])
            }
        }
        .padding(3)
        .background(outer.fill(theme.background))
        .overlay(outer.strokeBorder(theme.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Tone")
    }

    @ViewBuilder private func nudges(_ index: Int) -> some View {
        EditorNudge(axis: "X", value: $nodes[index].position.x)
        EditorNudge(axis: "Y", value: $nodes[index].position.y)
    }

    // MARK: - Tracks

    private var tracksStrip: some View {
        GeometryReader { proxy in
            let width = max(proxy.size.width - Self.labelWidth - 14, 1)
            VStack(spacing: 0) {
                HStack(spacing: 0) {
                    Text("RUN")
                        .font(.system(size: 11, weight: .medium, design: .monospaced))
                        .tracking(1.1)
                        .foregroundStyle(theme.muted)
                        .padding(.leading, 12)
                        .frame(width: Self.labelWidth, alignment: .leading)
                        .accessibilityHidden(true)
                    ruler(width: width)
                    Spacer(minLength: 0)
                }
                .frame(height: Self.rulerHeight)
                .overlay(alignment: .bottom) { WorkspaceRule() }
                ForEach(nodes) { trackRow($0, width: width) }
            }
            .overlay(alignment: .topLeading) { playhead(width: width, height: proxy.size.height) }
        }
        .frame(height: Self.rulerHeight + Self.rowHeight * CGFloat(nodes.count))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Run tracks")
    }

    /// The ruler is the playhead's slider: press or drag on it to scrub.
    private func ruler(width: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            Path { path in
                for second in stride(from: 0.0, through: Self.duration, by: 5) {
                    let x = width * CGFloat(second / Self.duration)
                    let major = second.truncatingRemainder(dividingBy: 15) == 0
                    path.move(to: CGPoint(x: x, y: major ? 4 : 15))
                    path.addLine(to: CGPoint(x: x, y: Self.rulerHeight))
                }
            }
            .stroke(theme.lineStrong, lineWidth: 1)
            ForEach([0.0, 15, 30, 45], id: \.self) { second in
                Text(Self.clock(second))
                    .font(.system(size: 10, design: .monospaced))
                    .foregroundStyle(theme.muted)
                    .offset(x: width * CGFloat(second / Self.duration) + 3, y: 3)
            }
        }
        .frame(width: width, height: Self.rulerHeight, alignment: .topLeading)
        .contentShape(Rectangle())
        .gesture(DragGesture(minimumDistance: 0).onChanged { scrub(to: $0.location.x / width) })
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end]) { press in
            let step = press.modifiers.contains(.shift) ? 10.0 : 1.0
            switch press.key {
            case .leftArrow: time = max(0, time - step)
            case .rightArrow: time = min(Self.duration, time + step)
            case .home: time = 0
            default: time = Self.duration
            }
            return .handled
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Playhead")
        .accessibilityValue("\(Self.clock(time)) of \(Self.clock(Self.duration))")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: time = min(Self.duration, time + 1)
            case .decrement: time = max(0, time - 1)
            @unknown default: break
            }
        }
    }

    /// A slanted-pixel handle on the ruler with a hairline down through every track.
    private func playhead(width: CGFloat, height: CGFloat) -> some View {
        let x = Self.labelWidth + width * CGFloat(time / Self.duration)
        return ZStack(alignment: .topLeading) {
            Rectangle()
                .fill(theme.accent)
                .frame(width: 1, height: max(height - Self.rulerHeight / 2, 0))
                .offset(x: x - 0.5, y: Self.rulerHeight / 2)
            SlantedPixel(size: 10, color: theme.accent)
                .offset(x: x - 5, y: Self.rulerHeight / 2 - 5)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func trackRow(_ node: Node, width: CGFloat) -> some View {
        let isSelected = node.id == selected
        let tone = color(node.tone)
        let shape = RoundedRectangle(cornerRadius: min(theme.smallRadius, 4), style: .continuous)
        return HStack(spacing: 0) {
            Text(node.label)
                .font(.system(size: 12))
                .foregroundStyle(isSelected ? theme.text : theme.muted)
                .lineLimit(1)
                .padding(.leading, 12)
                .frame(width: Self.labelWidth, height: Self.rowHeight, alignment: .leading)
                .contentShape(Rectangle())
                .onTapGesture { select(node.id) }
            shape.fill(tone.opacity(isSelected ? 0.42 : 0.22))
                .overlay(shape.strokeBorder(isSelected ? theme.accent : tone.opacity(0.5), lineWidth: isSelected ? 1.5 : 1))
                .frame(width: max(6, width * CGFloat(node.length / Self.duration)), height: Self.rowHeight - 8)
                .contentShape(shape)
                .onTapGesture { select(node.id) }
                .offset(x: width * CGFloat(node.start / Self.duration))
                .frame(width: width, alignment: .leading)
            Spacer(minLength: 0)
        }
        .frame(height: Self.rowHeight)
        .background(isSelected ? theme.accentSoft : .clear)
        .overlay(alignment: .leading) { SelectionPill(shown: isSelected).padding(.leading, 4) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(node.label) clip")
        .accessibilityValue("\(Self.clock(node.start)) to \(Self.clock(node.start + node.length))")
        .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction { select(node.id) }
    }

    private var statusLine: some View {
        HStack(spacing: 8) {
            SlantedPixel(size: 7)
            Text(status).lineLimit(1)
            Spacer(minLength: 8)
            Text("\(Self.clock(time)) / \(Self.clock(Self.duration))")
        }
        .font(.system(size: 12, design: .monospaced))
        .foregroundStyle(theme.muted)
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .accessibilityElement(children: .combine)
    }

    // MARK: - Model

    private var selectedIndex: Int { nodes.firstIndex { $0.id == selected } ?? 0 }

    private var status: String {
        if let from = linkFrom { return "Pick a node to link \(label(of: from)) to" }
        if !note.isEmpty { return note }
        if tool == .connect { return "Tap a node to start a link" }
        return "\(label(of: selected)) selected"
    }

    private func label(of id: String) -> String {
        nodes.first { $0.id == id }?.label ?? id
    }

    /// "Plan, node, links to Search and Edit".
    private func spokenName(of node: Node) -> String {
        let targets = links.filter { $0.from == node.id }.map { label(of: $0.to) }
        return targets.isEmpty ? "\(node.label), node" : "\(node.label), node, links to \(targets.formatted(.list(type: .and)))"
    }

    private func color(_ tone: Tone) -> Color {
        switch tone {
        case .neutral: theme.muted
        case .accent: theme.accent
        case .success: theme.success
        case .warning: theme.warning
        }
    }

    private func select(_ id: String) {
        selected = id
        note = ""
    }

    private func choose(_ next: Tool) {
        withAnimation(reduceMotion ? nil : .snappy(duration: 0.2)) { tool = next }
        linkFrom = nil
        note = ""
    }

    /// Selects the node; with Connect, the first tap picks the source and the
    /// second links it to the node tapped.
    private func tap(_ id: String) {
        guard tool == .connect else { return select(id) }
        guard let from = linkFrom else {
            select(id)
            linkFrom = id
            return
        }
        linkFrom = nil
        select(id)
        guard from != id else { return }
        if links.contains(where: { Set([$0.from, $0.to]) == Set([from, id]) }) {
            note = "\(label(of: from)) and \(label(of: id)) are already linked"
        } else {
            links.append(Link(from: from, to: id))
            note = "Linked \(label(of: from)) to \(label(of: id))"
        }
    }

    private func move(_ id: String, by delta: CGSize) {
        guard let index = nodes.firstIndex(where: { $0.id == id }) else { return }
        nodes[index].position.x += delta.width
        nodes[index].position.y += delta.height
    }

    private func panBy(_ translation: CGSize) {
        let origin = panOrigin ?? pan
        if panOrigin == nil {
            panOrigin = origin
            autoFit = false
        }
        pan = CGSize(width: origin.width + translation.width, height: origin.height + translation.height)
    }

    private func scrub(to fraction: CGFloat) {
        time = min(max(Double(fraction) * Self.duration, 0), Self.duration).rounded()
    }

    /// Zooms (up to 100%) and pans so every node fits below the toolbar.
    private func fit(in size: CGSize, animated: Bool) {
        let bounds = nodes.reduce(CGRect.null) { rect, node in
            rect.union(CGRect(x: node.position.x - Self.nodeSize.width / 2, y: node.position.y - Self.nodeSize.height / 2,
                              width: Self.nodeSize.width, height: Self.nodeSize.height))
        }
        .insetBy(dx: -16, dy: -16)
        let room = CGRect(x: 0, y: Self.toolbarInset, width: size.width, height: size.height - Self.toolbarInset)
        guard !bounds.isNull, room.width > 0, room.height > 0 else { return }
        let scale = min(1, max(0.4, min(room.width / bounds.width, room.height / bounds.height)))
        withAnimation(animated && !reduceMotion ? .snappy(duration: 0.3) : nil) {
            zoom = scale
            pan = CGSize(width: room.midX - bounds.midX * scale, height: room.midY - bounds.midY * scale)
        }
        autoFit = true
    }

    /// Which sides a link leaves and enters by: left and right when the nodes
    /// sit side by side, top and bottom when one is above the other.
    private static func sides(from a: CGPoint, to b: CGPoint) -> (exit: Side, entry: Side) {
        if abs(b.y - a.y) < nodeSize.height { return b.x >= a.x ? (.right, .left) : (.left, .right) }
        return b.y >= a.y ? (.bottom, .top) : (.top, .bottom)
    }

    private static func anchor(_ center: CGPoint, _ side: Side, pulled reach: CGFloat = 0) -> CGPoint {
        let half = CGSize(width: nodeSize.width / 2 + reach, height: nodeSize.height / 2 + reach)
        switch side {
        case .top: return CGPoint(x: center.x, y: center.y - half.height)
        case .bottom: return CGPoint(x: center.x, y: center.y + half.height)
        case .left: return CGPoint(x: center.x - half.width, y: center.y)
        case .right: return CGPoint(x: center.x + half.width, y: center.y)
        }
    }

    /// A cubic curve from the side of `from` facing `to`, its control points
    /// pulled out along each side's direction.
    private func curve(for link: Link) -> Path? {
        guard let from = nodes.first(where: { $0.id == link.from }), let to = nodes.first(where: { $0.id == link.to }) else { return nil }
        let (exit, entry) = Self.sides(from: from.position, to: to.position)
        let start = Self.anchor(from.position, exit)
        let end = Self.anchor(to.position, entry)
        let across = exit == .left || exit == .right ? abs(end.x - start.x) : abs(end.y - start.y)
        let reach = max(20, across / 2)
        var path = Path()
        path.move(to: start)
        path.addCurve(to: end, control1: Self.anchor(from.position, exit, pulled: reach), control2: Self.anchor(to.position, entry, pulled: reach))
        return path
    }

    private func ports(of id: String) -> Set<Side> {
        var sides = Set<Side>()
        for link in links where link.from == id || link.to == id {
            guard let a = nodes.first(where: { $0.id == link.from }), let b = nodes.first(where: { $0.id == link.to }) else { continue }
            let pair = Self.sides(from: a.position, to: b.position)
            sides.insert(link.from == id ? pair.exit : pair.entry)
        }
        return sides
    }

    /// Seconds as m:ss, the ruler's and the playhead's format.
    private static func clock(_ seconds: Double) -> String {
        let whole = Int(seconds.rounded())
        return "\(whole / 60):" + (whole % 60 < 10 ? "0" : "") + "\(whole % 60)"
    }
}

/// One axis of the node's position: − and + buttons around the value, and a
/// single adjustable element for VoiceOver.
private struct EditorNudge: View {
    @Environment(\.tutnTheme) private var theme
    var axis: String
    @Binding var value: CGFloat
    var step: CGFloat = 10

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        HStack(spacing: 0) {
            Text(axis)
                .font(.system(size: 11, weight: .medium, design: .monospaced))
                .foregroundStyle(theme.muted)
                .frame(width: 22)
            button(.minus, by: -step)
            Text("\(Int(value))")
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(theme.text)
                .frame(minWidth: 34, maxWidth: .infinity)
            button(.plus, by: step)
        }
        .frame(height: 28)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(axis) position")
        .accessibilityValue("\(Int(value))")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: value += step
            case .decrement: value -= step
            @unknown default: break
            }
        }
    }

    private func button(_ icon: SlantIcon, by delta: CGFloat) -> some View {
        Button { value += delta } label: {
            icon.font(.system(size: 10, weight: .semibold))
                .foregroundStyle(theme.muted)
                .frame(width: 26, height: 26)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(delta < 0 ? "Decrease \(axis)" : "Increase \(axis)")
    }
}

#Preview {
    TUTNCard("Editor") { EditorWorkbench() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}

#Preview("Wide") {
    TUTNCard("Editor") { EditorWorkbench() }
        .padding()
        .frame(width: 760)
        .background(TUTNTheme.sage.background)
}
