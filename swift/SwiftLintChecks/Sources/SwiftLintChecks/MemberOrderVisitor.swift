import SwiftSyntax

final class MemberOrderVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: MemberBlockItemListSyntax) -> SyntaxVisitorContinueKind {
        var highest: MemberSection?
        for member in node {
            guard let section = MemberSection.classify(member.decl) else {
                // Branches and nested blocks get their own visit.
                highest = nil
                continue
            }
            if let highest, section.rawValue < highest.rawValue {
                violations.append(
                    LintViolation(
                        position: member.decl.positionAfterSkippingLeadingTrivia, rule: .memberOrder,
                        message: "Place \(section.label) before \(highest.label)."
                    ))
            } else {
                highest = section
            }
        }
        return .visitChildren
    }
}

private enum MemberSection: Int {
    case types, shared, environment, state, stored, computed, initializers, body, views, methods, helpers

    var label: String {
        switch self {
        case .types: "nested types, type aliases and enum cases"
        case .shared: "static or class properties"
        case .environment: "environment properties"
        case .state: "state properties"
        case .stored: "stored properties"
        case .computed: "computed properties and subscripts"
        case .initializers: "initializers and deinitializers"
        case .body: "computed body"
        case .views: "other computed views"
        case .methods: "methods"
        case .helpers: "private or fileprivate methods"
        }
    }

    static func classify(_ declaration: DeclSyntax) -> Self? {
        switch declaration.as(DeclSyntaxEnum.self) {
        case .actorDecl, .classDecl, .enumDecl, .protocolDecl, .structDecl, .typeAliasDecl, .enumCaseDecl:
            return .types
        case .subscriptDecl: return .computed
        case .initializerDecl, .deinitializerDecl: return .initializers
        case .functionDecl(let method):
            return method.modifiers.contains { ["private", "fileprivate"].contains($0.name.text) }
                ? .helpers : .methods
        case .variableDecl(let property): return classify(property)
        default: return nil
        }
    }

    private static func classify(_ property: VariableDeclSyntax) -> Self {
        if property.modifiers.contains(where: { ["static", "class"].contains($0.name.text) }) {
            return .shared
        }
        for element in property.attributes {
            guard let attribute = element.as(AttributeSyntax.self) else { continue }
            switch attribute.attributeName.trimmedDescription.split(separator: ".").last {
            case "Environment", "EnvironmentObject": return .environment
            case "State", "StateObject", "FocusState", "GestureState": return .state
            default: continue
            }
        }
        guard let binding = property.bindings.first, let block = binding.accessorBlock else {
            return .stored
        }
        if case .accessors(let accessors) = block.accessors,
            accessors.allSatisfy({ ["willSet", "didSet"].contains($0.accessorSpecifier.text) })
        {
            return .stored
        }
        if binding.pattern.trimmedDescription == "body" { return .body }
        if binding.declaresOpaqueView { return .views }
        return .computed
    }
}
