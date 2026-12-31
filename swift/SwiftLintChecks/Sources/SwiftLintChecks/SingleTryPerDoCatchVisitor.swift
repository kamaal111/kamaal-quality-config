import SwiftSyntax

final class SingleTryPerDoCatchVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []
    private var bodiesWithTry: Set<SyntaxIdentifier> = []

    override func visit(_ node: TryExprSyntax) -> SyntaxVisitorContinueKind {
        guard node.questionOrExclamationMark == nil else { return .visitChildren }
        var ancestor = node.parent
        while let current = ancestor {
            if current.is(ClosureExprSyntax.self) || current.is(FunctionDeclSyntax.self)
                || current.is(MemberBlockSyntax.self) || current.is(AccessorBlockSyntax.self)
            {
                return .visitChildren
            }
            if let body = current.as(CodeBlockSyntax.self),
                let statement = body.parent?.as(DoStmtSyntax.self),
                !statement.catchClauses.isEmpty
            {
                if !bodiesWithTry.insert(body.id).inserted {
                    violations.append(
                        LintViolation(
                            position: node.tryKeyword.positionAfterSkippingLeadingTrivia,
                            rule: .singleTryPerDoCatch,
                            message: """
                            Keep at most one plain try expression in each do/catch body. \
                            Give each throwing operation its own do/catch, or extract it into a helper that handles its error. \
                            For a returned value, declare a typed let before do and assign it inside; \
                            the catch must exit, rethrow, or assign a fallback before the value is used afterward. \
                            Choose error handling for each operation rather than combining calls under one try.
                            """
                        )
                    )
                }
                return .visitChildren
            }
            ancestor = current.parent
        }
        return .visitChildren
    }
}
