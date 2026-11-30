//permite que o Angular disponibilize nosso serviço para outros componentes.
import { Injectable } from '@angular/core';
//fornece acesso ao plugin SQLite do Capacitor.
//permite criar e gerenciar conexões com o banco de dados.
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';

//informa ao Angular que essa classe pode ser injetada em outros arquivos.
@Injectable({
    //disponibiliza uma única instância do serviço para toda a aplicação.
    providedIn: 'root'
})
//- será responsável por inicializar e controlar nosso banco SQLite.
export class SqliteService {
    //cria o gerenciador de conexões do SQLite.
    private sqlite = new SQLiteConnection(CapacitorSQLite);
    //guardará a conexão com nosso banco de dados.
    private db: any = null;

    //método de inicialização
    async inicializarBanco(): Promise<void> {
        const conexaoAtiva = await this.sqlite.isConnection('escola', false);

        if(
            conexaoAtiva.result) {
                this.db = await this.sqlite.retrieveConnection('escola', false);
            } else {
                this.db = await this.sqlite.createConnection(
                    'escola',
                    false,
                    'no-encryption',
                    1,
                    false
            );
         }
         const bancoAberto = await this.db.isDBOpen();

         if (!bancoAberto.result) {
            await this.db.open();
         }
    }
    //Criar a tabela de alunos
    async criarTabelaAlunos(): Promise<void> {

        if (!this.db) {
            throw new Error('Banco de dados não inicializado!');
        }

        await this.db.execute(
            `CREATE TABLE IF NOT EXISTS alunos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                email TEXT,
                idade INTEGER
            );`
        );
    }
    //Preparar o banco de dados
    async configurarBanco(): Promise<void> {
        await this.inicializarBanco();
        await this.criarTabelaAlunos();
    }


}