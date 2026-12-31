import Testing

@testable import SwiftLintChecks

struct TopLevelDeclarationTests {
    @Test(arguments: ["public", "package"])
    func `rejectsExposedAliases`(_ access: String) {
        let source = "\(access) typealias ID = Int"
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift") == [
            "A.swift:1:1: error: Use the original type directly instead of exposing a top-level type alias. [top_level_declaration]"
        ])
    }

    @Test
    func `checksNestedBranches`() {
        let source = """
            #if DEBUG
            func run() {}
            #else
            #if TEST
                private func test() {}
            #endif
            #endif
            """
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift") == [
            "A.swift:2:1: error: Move this function into an owning type. [top_level_declaration]",
            "A.swift:5:5: error: Move this function into an owning type. [top_level_declaration]",
        ])
    }

    @Test
    func `acceptsScopedDeclarations`() {
        let source = """
            typealias ID = Int
            internal typealias Name = String
            private typealias Value = Double
            struct A {
                public typealias ID = Int

                func run() { func local() {} }
            }
            """
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift").isEmpty)
    }
}
