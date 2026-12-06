// Content: rendered text and its changes. Prose and its element map for any
// markdown renderer, a markdown editor, diffs of text and of records, facts
// as a description list, and JSON as a tree.
export { Prose, createProseComponents, type ProseProps, type ProseCodeProps, type ProseComponents } from './Prose'
export { proseComponents, ProseCode } from './proseComponents'
export { MarkdownEditor, type MarkdownEditorProps, type MarkdownTool } from './MarkdownEditor'
export { DiffView, type DiffViewProps, type DiffViewLayout, type DiffLine, type DiffHunk } from './DiffView'
export { FieldDiff, type FieldDiffProps, type FieldDiffField, type FieldDiffChange } from './FieldDiff'
export { DescriptionList, type DescriptionListProps, type DescriptionListItemProps, type DescriptionItem } from './DescriptionList'
export { JsonTree, type JsonTreeProps, type JsonValue } from './JsonTree'
