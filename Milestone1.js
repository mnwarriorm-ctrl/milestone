import antlr4 from 'antlr4';
import TinyPLListener from './TinyPLListener.js'

class MyVisitor extends TinyPLListener {
    constructor(output) {
        super();
        this.output = output;
        this.functions = {};
        this.envStack = [{}];
        this.skipDepth = 0;
    }

    get currentEnv() {
        return this.envStack[this.envStack.length - 1];
    }

    // Dynamic scope: stack дээрээс доош хайна
    lookupVar(name) {
        for (let i = this.envStack.length - 1; i >= 0; i--) {
            if (name in this.envStack[i]) {
                return this.envStack[i];
            }
        }
        return null;
    }

    enterFunctionDeclaration(ctx) {
        if (this.skipDepth > 0) { this.skipDepth++; return; }
        const name = ctx.children[1].getText();
        const body = ctx.children[3];
        this.functions[name] = body;
        this.skipDepth++; // биеийг автоматаар walk хийхгүй байлгана
    }

    exitFunctionDeclaration(ctx) {
        if (this.skipDepth > 0) this.skipDepth--;
    }

    enterVariableDeclaration(ctx) {
        if (this.skipDepth > 0) return;
        const name = ctx.children[1].getText();
        this.currentEnv[name] = undefined;
    }

    enterAssignment(ctx) {
        if (this.skipDepth > 0) return;
        const name = ctx.children[0].getText();
        const valToken = ctx.children[2].getText();
        const value = isNaN(valToken) ? valToken : Number(valToken);
        const env = this.lookupVar(name);
        if (env) env[name] = value;
        else this.currentEnv[name] = value;
    }

    enterCall(ctx) {
        if (this.skipDepth > 0) return;
        const token = ctx.children[0].getText();

        if (token === 'print') {
            const varName = ctx.children[2].getText();
            const env = this.lookupVar(varName);
            const val = env ? env[varName] : undefined;
            this.output.push(String(val));
            return;
        }

        const funcBody = this.functions[token];
        if (!funcBody) return;

        // Dynamic scope: шинэ frame нэмнэ, walk хийнэ
        this.envStack.push({});
        antlr4.tree.ParseTreeWalker.DEFAULT.walk(this, funcBody);
        this.envStack.pop();
    }
}

export default class Milestone1 {
    constructor(tree) {
        this.tree = tree;
    }

    run() {
        var output = [];
        var treeVisitor = new MyVisitor(output);
        antlr4.tree.ParseTreeWalker.DEFAULT.walk(treeVisitor, this.tree);
        return output;
    }
}