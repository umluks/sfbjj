export function handleSupabaseError(error: unknown, defaultMessage: string): Error {
  if (!error) return new Error(defaultMessage);

  console.error("Supabase Error Log:", error);

  const errObj = typeof error === 'object' && error !== null
    ? (error as { message?: string; name?: string; code?: string })
    : {};

  // Mapeia erros de rede / bloqueio de conexão
  if (
    errObj.message?.includes('Failed to fetch') ||
    errObj.name === 'TypeError' ||
    errObj.message?.includes('NetworkError')
  ) {
    return new Error(
      'Falha de conexão com os servidores. Verifique sua conexão com a internet ou desative temporariamente bloqueadores de anúncios (AdBlock/Brave Shields).'
    );
  }

  // Mapeia códigos de erros comuns do PostgreSQL
  const code = errObj.code;
  let userFriendlyMessage: string;

  switch (code) {
    case '23505': // unique_violation
      if (errObj.message?.includes('cpf')) {
        userFriendlyMessage = 'Já existe um cadastro com este CPF.';
      } else if (errObj.message?.includes('email')) {
        userFriendlyMessage = 'Já existe um cadastro com este e-mail.';
      } else if (errObj.message?.includes('uniq_aluno_aula_data') || errObj.message?.includes('frequencias')) {
        userFriendlyMessage = 'Você já realizou check-in nesta aula hoje!';
      } else {
        userFriendlyMessage = 'Erro de duplicidade: Um registro com dados únicos informados já existe.';
      }
      break;
    case '23503': // foreign_key_violation
      userFriendlyMessage = 'Não é possível realizar esta operação pois o registro está vinculado a outras informações no sistema.';
      break;
    case '42501': // insufficient_privilege / RLS policy violation
      userFriendlyMessage = 'Você não possui permissão para realizar esta operação.';
      break;
    case 'P0001': // raise_exception (ex: validação via trigger)
      userFriendlyMessage = errObj.message || 'Erro de validação no banco de dados.';
      break;
    default:
      userFriendlyMessage = errObj.message || defaultMessage;
  }

  return new Error(userFriendlyMessage);
}
