# KeyHunt Caçatal Pool

## Descrição / Description

**Português:**
O KeyHunt Caçatal Pool é um projeto para busca e validação de chaves criptográficas, desenvolvido em Node.js. O sistema percorre um intervalo de chaves privadas, gera os respectivos endereços públicos utilizando a biblioteca CoinKey e os compara com uma lista de endereços de verificação (incluindo um endereço adicional configurado via arquivo .env). Além disso, o projeto monitora o progresso da busca através de métricas de desempenho, atualizando arquivos de estado como "input.txt", "output.txt" e "progress.txt". Ao encontrar resultados válidos, os dados são enviados para uma API para a validação final.

**English:**
KeyHunt Caçatal Pool is a Node.js project designed for searching and validating cryptographic keys. The system scans through a range of private keys, generates their corresponding public addresses using the CoinKey library, and compares them against a verification list (including an additional address set via the .env file). Additionally, the project monitors the progress of the search with performance metrics, updating state files such as "input.txt", "output.txt", and "progress.txt". When valid results are found, the data is sent to an API for final validation.

![Screenshot](screenshot.png)

## Requisitos / Requirements

- Node.js (versão 14 ou superior / version 14 or higher)
- yarn (ou outro gerenciador de pacotes / or another package manager)

## Instalação / Installation

1. **Clone o repositório: / Clone the repository:**
   ```
   git clone https://github.com/douglasrubims/keyhunt-cacatal-pool.git
   ```

2. **Acesse o diretório do projeto: / Navigate to the project directory:**
   ```
   cd keyhunt-cacatal-pool
   ```

3. **Instale as dependências: / Install dependencies:**
   ```
   yarn install
   ```

4. **Configuração das variáveis de ambiente / Environment Variables Configuration:**
Crie um arquivo `.env` na raiz do projeto com o seguinte conteúdo (ajuste conforme necessário): / Create a `.env` file in the root of the project with the following content (adjust as necessary):
   ```
   API_URL="https://bitcoinflix.replit.app/api/block"
   POOL_TOKEN="your-pool-token"
   ADDITIONAL_ADDRESS="1BY8GQbnueYofwSuFAT3USAhGjPrkxDdW9" # BTC Puzzle 67
   ```

## Uso / Usage

Para executar o projeto, utilize o comando: / To run the project, use the command:
```
yarn start
```

**Fluxo da aplicação:**
- Consulta de dados do bloco via API.
- Criação e leitura do arquivo "input.txt" com os endereços a serem verificados.
- Varredura de um intervalo definido para geração de chaves privadas.
- Derivação dos endereços públicos e comparação com a lista de verificação.
- Monitoramento do progresso com salvamento contínuo do estado atual em "progress.txt". Caso o programa seja fechado, o progresso é preservado e, ao reiniciar, a execução retoma do último ponto salvo.
- Registro dos resultados válidos em "output.txt" e envio dos dados para a API para validação final.

**Application workflow:**  
- Retrieve block data from an API.
- Prepare and read the "input.txt" file containing the addresses to be verified.
- Scan a defined range to generate private keys.
- Derive public addresses and compare them against the verification list.
- Monitor progress by continuously saving the current state in "progress.txt". If the application is closed, upon restart it resumes from the last saved state.
- Log valid results to "output.txt" and send the data to the API for final validation.

## Contribuição / Contribution

Contribuições são bem-vindas! / Contributions are welcome!

1. Faça um fork do repositório. / Fork the repository.
2. Crie uma branch para a sua feature: / Create a branch for your feature:
   ```
   git checkout -b my-feature
   ```
3. Realize suas alterações e faça commit com uma mensagem descritiva. / Make your changes and commit with a descriptive message.
4. Envie a branch para o repositório remoto: / Push the branch to the remote repository:
   ```
   git push origin my-feature
   ```
5. Abra um Pull Request para revisão. / Open a Pull Request for review.

## Licença / License

Este projeto está licenciado sob a licença MIT. / This project is licensed under the MIT License.

## Meu querido Caçatal, junte-se à nossa Comunidade!

Estamos aqui para te convidar a fazer parte da comunidade Caçatal! Se você gosta de desafios e quer se conectar com outros caçatais, venha com a gente nas seguintes plataformas:

- **YouTube**: [Mestre Caçatal](https://youtube.com/@mestrecacatal) - Dê uma olhada nos vídeos e descubra mais sobre os desafios que estão rolando por lá!
- **Discord**: [Entrar no Discord](https://discord.com/invite/ZFP4QrWney) - Venha conversar com a galera em tempo real e trocar ideias sobre os desafios com outros caçatais.
- **Telegram**: [Grupo do Telegram](https://t.me/bpuzzles) - Fique por dentro das novidades e interaja com a comunidade.
- **Site dos Desafios**: [Bitcoin Puzzles](https://bitcoinpuzzles.io) - Explore os desafios e coloque suas habilidades à prova!

---

## My dear Caçatal, join our Community!

We are here to invite you to be part of the Caçatal community! If you enjoy challenges and want to connect with other caçatais, come join us on the following platforms:

- **YouTube**: [Mestre Caçatal](https://youtube.com/@mestrecacatal) - Check out the videos and learn more about the challenges happening over there!
- **Discord**: [Join the Discord](https://discord.com/invite/ZFP4QrWney) - Come chat with the crew in real-time and share ideas with other caçatais.
- **Telegram**: [Telegram Group](https://t.me/bpuzzles) - Stay updated with news and interact with the community.
- **Challenge Website**: [Bitcoin Puzzles](https://bitcoinpuzzles.io) - Explore the challenges and put your skills to the test!
