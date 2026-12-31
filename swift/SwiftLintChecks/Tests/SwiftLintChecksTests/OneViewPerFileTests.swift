import Testing

@testable import SwiftLintChecks

struct OneViewPerFileTests {
    @Test
    func `reportsEachAdditionalView`() {
        let source = """
            struct Header: View {}
            struct Footer: SwiftUI.View {}
            class Card: Base, View {}
            enum Page: View {}
            """
        let error = "error: Move this view into its own file. [one_view_per_file]"
        #expect(SwiftLint.diagnostics(source: source, path: "Views.swift") == [
            "Views.swift:2:8: \(error)",
            "Views.swift:3:7: \(error)",
            "Views.swift:4:6: \(error)",
        ])
    }

    @Test
    func `ignoresHelpersAndResetsBetweenFiles`() {
        let source = """
            private struct Icon: View {}
            struct Header: View { struct Nested: View {} }
            fileprivate enum Label: View {}
            private struct Footer: SwiftUI.View {}
            extension Other: View {}
            class Model: Other.View {
                func make() { struct Local: View {} }
            }
            """
        #expect(SwiftLint.diagnostics(source: source, path: "Header.swift").isEmpty)
        #expect(SwiftLint.diagnostics(source: "struct Footer: SwiftUI.View {}", path: "Footer.swift").isEmpty)
    }
}
