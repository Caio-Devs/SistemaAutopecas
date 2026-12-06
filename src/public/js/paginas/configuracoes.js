// ==================================================
// CARWEAR - CONFIGURAÇÕES
// Mostra o usuário logado e a situação real do banco e da árvore.
// ==================================================

window.CarWear.paginas.configuracoes = {

    async iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);

        $("configNome").textContent = C.usuario?.nome || "–";
        $("configPerfil").textContent = C.usuario?.perfil === "administrador" ? "Administrador" : "Operador";

        try {
            const avl = await C.api.get("/api/estrutura/avl");
            $("configBanco").textContent = avl.carregada ? "Conectado" : `Indisponível${avl.ultimoErro ? ` (${avl.ultimoErro})` : ""}`;
            $("configProdutos").textContent = C.numero(avl.produtos);
            $("configAltura").textContent = `${avl.altura} (máxima teórica ${avl.alturaMaximaTeorica})`;
            $("configBalanceada").textContent = avl.balanceadaEOrdenada ? "Sim" : "Não";
        } catch (erro) {
            $("configBanco").textContent = erro.message;
        }
    }

};
