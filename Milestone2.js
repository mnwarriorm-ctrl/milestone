import antlr4 from 'antlr4';
import TinyPLListener from './TinyPLListener.js'

class MyVisitor extends TinyPLListener {
    constructor(output) {
        super();
        this.output = output;
        this.functions = {}; // name -> { body, closureEnvIndex }
        this.envStack = [{}];
        this.skipDepth = 0;
    }

    get currentEnv() {
        return this.envStack[this.envStack.length - 1];
    }

    // Static scope: зарлагдсан орчноос (closure chain) хайна
    lookupVarInChain(name, chainIndices) {
        for (let i = chainIndices.length - 1; i >= 0; i--) {
            const env = this.envStack[chainIndices[i]];
            if (env && name in env) return env;
        }
        return null;
    }

    // Одоогийн scope chain
    get scopeChain() {
        return this._scopeChain;
    }

    enterFunctionDeclaration(ctx) {
        if (this.skipDepth > 0) { this.skipDepth++; return; }
        const name = ctx.children[1].getText();
        const body = ctx.children[3];
        // Функц зарлагдах үеийн scope chain-г хадгална (static scope)
        this.functions[name] = {
            body,
            closureChain: [...this._currentChain]
        };
        this.skipDepth++;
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
        const env = this.lookupVarInChain(name, this._currentChain);
        if (env) env[name] = value;
        else this.currentEnv[name] = value;
    }

    enterCall(ctx) {
        if (this.skipDepth > 0) return;
        const token = ctx.children[0].getText();

        if (token === 'print') {
            const varName = ctx.children[2].getText();
            const env = this.lookupVarInChain(varName, this._currentChain);
            const val = env ? env[varName] : undefined;
            this.output.push(String(val));
            return;
        }

        const func = this.functions[token];
        if (!func) return;

        // Static scope: closure chain + шинэ frame
        const newEnvIndex = this.envStack.length;
        this.envStack.push({});
        const prevChain = this._currentChain;
        this._currentChain = [...func.closureChain, newEnvIndex];

        antlr4.tree.ParseTreeWalker.DEFAULT.walk(this, func.body);

        this.envStack.pop();
        this._currentChain = prevChain;
    }
}

export default class Milestone2 {
    constructor(tree) {
        this.tree = tree;
    }

    run() {
        var output = [];
        var treeVisitor = new MyVisitor(output);
        // Глобал орчны chain: index 0
        treeVisitor._currentChain = [0];
        antlr4.tree.ParseTreeWalker.DEFAULT.walk(treeVisitor, this.tree);
        return output;
    }
}