import asyncio
import os
from browser_use import Agent, ChatAnthropic
from dotenv import load_dotenv

load_dotenv()

async def main():
    # Inicializa o modelo (Exige ANTHROPIC_API_KEY no .env)
    llm = ChatAnthropic(
        base_url="http://192.168.1.79:20128/v1",
        api_key="sk-4d17a0a7e062b95e-dpfpwg-9d1ccc2f",
        model="home-labs" # Ou o nome do seu combo
    )

    # Cria o agente com o modelo
    agent = Agent(
        task="Vá até o Google. Pesquise por 'iPhone 17 preço'. Analise os resultados e extraia o título, o preço e o link para as 10 melhores ofertas do iPhone 17. Retorne os dados formatados em uma lista.",
        llm=llm
    )

    # Executa a tarefa
    await agent.run()

if __name__ == "__main__":
    asyncio.run(main())
