import { makeAutoObservable } from "mobx";

export class LoadingStore {
    private operations = new Map<number, string>();
    private nextId = 0;

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    get isLoading() {
        return this.operations.size > 0;
    }
    get label() {
        return Array.from(this.operations.values()).at(-1) ?? "";
    }

    /** Each caller releases only its own operation, including on failure/unmount. */
    begin(label: string) {
        const id = ++this.nextId;
        this.operations.set(id, label);
        return () => this.finish(id);
    }

    async run<T>(label: string, operation: () => Promise<T>): Promise<T> {
        const finish = this.begin(label);
        try {
            return await operation();
        } finally {
            finish();
        }
    }

    private finish(id: number) {
        this.operations.delete(id);
    }
}

export default new LoadingStore();
