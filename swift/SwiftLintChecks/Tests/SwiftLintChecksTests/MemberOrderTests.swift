import Testing

@testable import SwiftLintChecks

struct MemberOrderTests {
    @Test
    func `reportsEachMisplacedMember`() {
        let source = """
            struct Example {
                func read() {}

                let id = 1
                var count = 0 { didSet {} }
            }
            """
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift") == [
            "A.swift:4:5: error: Place stored properties before methods. [member_order]",
            "A.swift:5:5: error: Place stored properties before methods. [member_order]",
        ])
    }

    @Test(arguments: ["private", "fileprivate"])
    func `checksVisibility`(_ access: String) {
        let source = "extension A {\n    \(access) func hide() {}\n\n    public func show() {}\n}"
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift") == [
            "A.swift:4:5: error: Place methods before private or fileprivate methods. [member_order]"
        ])
    }

    @Test
    func `acceptsOrderedSections`() {
        let source = """
            struct A {
                typealias ID = Int
                enum B { case value }
                static var shared: Int { 1 }
                @EnvironmentObject var model: Model
                @Environment(\\.dismiss) var dismiss
                @GestureState var gesture = false
                @FocusState var focused: Bool
                @StateObject var store = Store()
                @State var count = 0
                let id = 1
                var total: Int { count }
                subscript(index: Int) -> Int { index }

                init() {}

                var body: some View { header }
                var header: some View { Text("Hello") }

                func show() {}

                private func hide() {}
            }
            """
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift").isEmpty)
    }

    @Test
    func `isolatesNestedBlocksAndBranches`() {
        let source = """
            struct A {
                struct B {
                    func run() {}

                    let id = 1
                }
                func run() {}

                #if DEBUG
                let id = 1
                #else
                var count: Int { 1 }
                let id = 2
                #endif
                static let value = 0
                associatedtype T
                typealias ID = Int
            }
            """
        #expect(SwiftLint.diagnostics(source: source, path: "A.swift") == [
            "A.swift:5:9: error: Place stored properties before methods. [member_order]",
            "A.swift:7:5: error: Separate initializers and methods from adjacent members with a blank line. [member_spacing]",
            "A.swift:13:5: error: Place stored properties before computed properties and subscripts. [member_order]",
        ])
    }
}
