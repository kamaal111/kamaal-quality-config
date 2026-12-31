import Testing

@testable import SwiftLintChecks

struct NoAnyViewTests {
    @Test
    func `reportsTypeAndExpressionReferences`() {
        let source = """
            AnyView(Text("Hi"))
            let views: [SwiftUI.AnyView]
            typealias Content = `AnyView`
            let item: AnyView = SwiftUI.`AnyView`(view)
            """
        let error = "error: Use generics, some View, or @ViewBuilder instead of AnyView. [no_any_view]"
        #expect(SwiftLint.diagnostics(source: source, path: "Example.swift") == [
            "Example.swift:1:1: \(error)",
            "Example.swift:2:21: \(error)",
            "Example.swift:3:21: \(error)",
            "Example.swift:4:11: \(error)",
            "Example.swift:4:29: \(error)",
        ])
    }

    @Test
    func `acceptsOpaqueViewsAndUnrelatedText`() {
        let source = """
            struct Card: View {
                var body: some View { Text("AnyView") } // AnyView
            }
            let model = AnyViewModel()
            """
        #expect(SwiftLint.diagnostics(source: source, path: "Card.swift").isEmpty)
    }
}
