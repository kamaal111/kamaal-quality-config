import SwiftSyntax

extension PatternBindingSyntax {
    var declaresOpaqueView: Bool {
        guard let type = typeAnnotation?.type.as(SomeOrAnyTypeSyntax.self) else { return false }
        return type.someOrAnySpecifier.tokenKind == .keyword(.some)
            && ["View", "SwiftUI.View"].contains(type.constraint.trimmedDescription)
    }
}
