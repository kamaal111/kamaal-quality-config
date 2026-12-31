import Testing

@testable import SwiftLintChecks

struct CollectionLayoutTests {
    @Test
    func `Checks collection_layout diagnostic locations`() {
        check("let a = [\n  1, 2, 3\n]", at: ["2:6", "2:9"])
        check("let a = [\n  1: 2, 3: 4\n]", at: ["2:9"])
        check("let a = [\n  [\n    1, 2\n  ], [3, 4]\n]", at: ["3:8", "4:6"])
        check("let a = [\n  f(\n    1\n  ), /* ok */ 2\n]", at: ["4:15"])
        check("let a = [1, 2]\nlet b = [:]\nlet c = []\nlet d = [1, /*\n*/ 2]\nlet e = [1: f(\n  2),\n  3: 4]", at: [])
    }

    private func check(_ source: String, at locations: [String]) {
        let expected = locations.map {
            "Example.swift:\($0): error: Place each element of a multiline collection on its own line. [collection_layout]"
        }
        #expect(SwiftLint.diagnostics(source: source, path: "Example.swift") == expected)
    }
}
