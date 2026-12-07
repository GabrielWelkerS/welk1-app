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
                idade INTEGER,
                sincronizado INTEGER DEFAULT 0
            );`
        );
    }
    //Preparar o banco de dados
    async configurarBanco(): Promise<void> {
        await this.inicializarBanco();
        await this.criarTabelaAlunos();
        await this.adicionarColunaSincronizado();
        await this.adicionarColunaExcluido();
        await this.adicionarColunaIdServidor();
    }
    //Verificar se a tabela alunos realmente foi criada.
    async testarBanco(): Promise<void> {
        console.log('TESTE DO BANCO INICIADO!')
        const resultado = await this.db.query(
            'SELECT name FROM sqlite_master WHERE type = "table";'
        );
        console.log('Tabelas do banco:', JSON.stringify(resultado.values, null, 2));
        const alunos = await this.db.query('SELECT * FROM alunos;');
        console.log(
            'Dados dos alunos:',
            JSON.stringify(alunos.values, null, 2)
        );
        console.log('Alunos cadastrados:', JSON.stringify(alunos.values, null, 2));

        //Testa a busca de alunos pendentes de sincronização
        const pendentes = await this.listarPendentesSincronizacao();
        console.log(
            'Alunos pendentes de sincronização:',
            JSON.stringify(pendentes, null, 2)
        );
    }
    //Adicionar aluno ao banco de dados.
   async cadastrarAluno(
    nome:string,
    email:string,
    idade:number
   ): Promise<void> {
    const sql = `
        INSERT INTO alunos (nome, email, idade)
        VALUES (?, ?, ?);
    `;

    const valores = [nome, email, idade];

    await this.db.run(sql, valores);

    const resultado = await this.db.query(
        'SELECT * FROM alunos ORDER BY id DESC LIMIT 1;'
    );

    console.log(
        'Último aluno cadastrado:',
        JSON.stringify(resultado.values, null, 2)
    );
   }

    async listarAlunos(): Promise<any[]> {
        const resultado = await this.db.query(
            'SELECT * FROM alunos WHERE excluido = 0;'
        );
        return resultado.values ?? [];
    }
    //Listar todos os alunos pendentes de sincronização com o servidor (incluindo os excluidos).
    async listarPendentesSincronizacao(): Promise<any[]> {
        const resultado = await this.db.query(
            'SELECT * FROM alunos WHERE sincronizado = 0;'
        );
        return resultado.values ?? [];
    }

    async buscarAlunoPorId(id: number): Promise<any> {
        const resultado = await this.db.query(
            'SELECT * FROM alunos  WHERE id = ?;',
            [id]
        );
        return resultado.values?.[0] ?? null;
    }

    async atualizarAluno(
        id: number,
        nome: string,
        email: string,
        idade: number
    ): Promise<void> {
        const sql = `
            UPDATE alunos
            SET nome = ?, email = ?, idade = ?, sincronizado = 0
            WHERE id = ?;
        `;

        const valores = [nome, email, idade, id];

        await this.db.run(sql, valores);

        console.log('Aluno atualizado com sucesso!');
    }

    async excluirAluno(id: number): Promise<void> {
        const sql = `
            UPDATE alunos
            SET excluido = 1, sincronizado = 0
            WHERE id = ?;
        `;
        await this.db.run(sql, [id]);
        const resultado = await this.db.query(
            'SELECT * FROM alunos WHERE id = ?;',
            [id]
        );
        console.log(
            'Aluno após exclusão:',
            JSON.stringify(resultado.values, null, 2)
        );

        console.log('Aluno marcado como excluido!');
    }

    //mMigração de dados para o SQLite
        async adicionarColunaSincronizado(): Promise<void> {
            const resultado = await this.db.query(
                'PRAGMA table_info(alunos);'
            );

            const colunaExiste = resultado.values?.some(
                (coluna: any) => coluna.name === 'sincronizado'
            );

            if (!colunaExiste) {
                await this.db.execute(
                    `ALTER TABLE alunos 
                    ADD COLUMN sincronizado INTEGER DEFAULT 0;`
                );
                console.log('Clouna sincronizada adicionada com sucesso!');
            }
        }

        async adicionarColunaExcluido(): Promise<void> {
            const resultado = await this.db.query(
                'PRAGMA  table_info(alunos);'
            );
            const colunaExiste = resultado.values?.some(
                (coluna: any) => coluna.name === 'excluido'
            );
            if (!colunaExiste) {
                await this.db.execute(
                    `ALTER TABLE alunos
                     ADD COLUMN excluido INTEGER DEFAULT 0;`
                );
                console.log('Coluna excluido adicionada!');
            }
        }

        //Adicionar a coluna idServidor para relacionar os alunos locais ao registros do PostgreSQL.
        async adicionarColunaIdServidor(): Promise<void> {
            const resultado = await this.db.query('PRAGMA table_info(alunos);');

            const colunaExiste = resultado.values?.some(
                (coluna: any) => coluna.name === 'idServidor'
            );

            if (!colunaExiste) {
                await this.db.execute(
                    `ALTER TABLE alunos ADD COLUMN idServidor INTEGER;`
                );
                console.log('Coluna idServidor adicionada!');
            }
        }

        // Salvar o ID do PostgreSQL e marca o aluno como sincronizado.
        async marcarComoSincronizado(
            id: number,
            idServidor: number,
        ): Promise<void> {

            const sql = `
                UPDATE alunos
                SET idServidor = ?, sincronizado = 1
                WHERE id = ?;
            `;
            
            await this.db.run(sql, [idServidor, id]);

            console.log('Aluno sincronizado com sucesso!');
        }
}

