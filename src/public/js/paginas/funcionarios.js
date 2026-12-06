// ==================================================
// CARWEAR - FUNCIONÁRIOS (consulta)
// O cadastro e as permissões ficam na tela Controles.
// ==================================================

window.CarWear.paginas.funcionarios = {

    async iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        let funcionarios = [];

        function desenhar() {
            const texto = $("pesquisaFuncionario").value.trim().toLowerCase();
            const perfil = $("perfilFuncionario").value;
            const status = $("statusFuncionario").value;
            const lista = funcionarios.filter((f) =>
                (!texto || `${f.nome} ${f.login}`.toLowerCase().includes(texto)) &&
                (!perfil || f.perfil.toLowerCase() === perfil) &&
                (!status || f.ativo === (status === "ativo")));

            $("tabelaFuncionarios").innerHTML = lista.length === 0
                ? `<tr><td colspan="6" class="text-center text-secondary py-4">Nenhum funcionário encontrado.</td></tr>`
                : lista.map((f) => `<tr>
                    <td>F${String(f.idUsuario).padStart(3, "0")}</td>
                    <td class="fw-semibold">${C.esc(f.nome)}</td>
                    <td>${C.esc(f.login)}</td>
                    <td>${C.esc(f.perfil)}</td>
                    <td>${f.dataCadastro ? new Date(f.dataCadastro).toLocaleDateString("pt-BR") : `<span class="text-secondary">—</span>`}</td>
                    <td><span class="badge ${f.ativo ? "text-bg-success" : "text-bg-secondary"}">${f.ativo ? "Ativo" : "Inativo"}</span></td>
                </tr>`).join("");
        }

        $("btnIrControles").addEventListener("click", () => document.querySelector("button[data-page=controles]")?.click());
        ["pesquisaFuncionario", "perfilFuncionario", "statusFuncionario"].forEach((id) => $(id).addEventListener("input", desenhar));

        try {
            funcionarios = await C.api.get("/api/funcionarios");
            const ativos = funcionarios.filter((f) => f.ativo).length;
            $("funcTotal").textContent = C.numero(funcionarios.length);
            $("funcAtivos").textContent = C.numero(ativos);
            $("funcInativos").textContent = C.numero(funcionarios.length - ativos);
            $("funcAdmins").textContent = C.numero(funcionarios.filter((f) => f.perfil.toLowerCase() === "administrador").length);
            desenhar();
        } catch (erro) {
            $("tabelaFuncionarios").innerHTML =
                `<tr><td colspan="6" class="text-center text-danger py-4">${C.esc(erro.message)}</td></tr>`;
        }
    }

};
