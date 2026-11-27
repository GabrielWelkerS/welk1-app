import { Injectable, inject } from "@angular/core";
import { Storage } from "@ionic/storage-angular";

@Injectable({
    providedIn: 'root'
})
export class StorageService {

    private storage = inject(Storage);
    //Ioni Storage: Inicializa o armazenamento antes de salvar ou recuperar informações.
    private storageReady = this.storage.create();

    //Ionic Storage: método: salvar dados.
    async salvar(chave: string, valor: any): Promise<void> {
        const storage = await this.storageReady;
        await storage.set(chave,valor);
    }
    //Ionic Storage: método para recuperar dados armazenados.
    async buscar(chave: string): Promise<any> {
        const storage = await this.storageReady;
        return await storage.get(chave);
    }
    //Ioni Storage: método: excluir dados.
    async excluir(chave: string): Promise<void> {
        const storage = await this.storageReady;
        await storage.remove(chave);
    }
    //Ionic Storage: método para limpar todo o armazenamento local.
    async limpar(): Promise<void> {
        const storage = await this.storageReady;
        await storage.clear();
    }
}