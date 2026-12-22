import fs from 'node:fs';

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function emit(payload) {
  process.stdout.write(JSON.stringify(payload));
}

const raw = readStdin();
if (!raw.trim()) {
  emit({ decision: 'allow' });
  process.exit(0);
}

let input;
try {
  input = JSON.parse(raw);
} catch {
  emit({ decision: 'allow' });
  process.exit(0);
}

const toolName = input?.toolCall?.name || '';
const args = input?.toolCall?.args || {};

// 1. Proteção de arquivos sensíveis (.env, chaves e dados pessoais versionados)
if (toolName === 'read_file' || toolName === 'write_file' || toolName === 'edit_file') {
  const targetPath = String(args.Path || args.path || '').replace(/\\/g, '/').toLowerCase();
  const baseName = targetPath.split('/').pop() || '';

  const isSecretEnv =
    (baseName === '.env' || (baseName.startsWith('.env.') && baseName !== '.env.example')) ||
    baseName.endsWith('.pem') ||
    baseName.endsWith('.key');

  if (isSecretEnv) {
    emit({
      decision: 'deny',
      reason: 'Bloqueado pela política de segurança do SFBJJ: acesso direto a arquivos .env ou chaves privadas não é permitido.',
    });
    process.exit(0);
  }
}

// 2. Proteção de comandos destrutivos ou críticos em terminal
if (toolName === 'run_command') {
  const cmd = String(args.CommandLine || args.command || '');

  // Bloqueio rígido para leitura de .env via terminal ou limpeza destrutiva sem controle
  if (/(^|[\s;|&])(cat|type|get-content|gc)\s+[^\n]*\.env(\s|$|['"])/i.test(cmd) && !/\.env\.example/i.test(cmd)) {
    emit({
      decision: 'deny',
      reason: 'Bloqueado pela política de segurança do SFBJJ: não exiba o conteúdo de arquivos .env no terminal.',
    });
    process.exit(0);
  }

  // Exige confirmação explícita para operações destrutivas, deploy ou alteração remota
  const criticalPatterns = [
    /git\s+push(\s|$)/i,
    /git\s+reset\s+--hard/i,
    /rm\s+-rf/i,
    /remove-item\s+.*-recurse.*-force/i,
    /supabase\s+(db\s+reset|db\s+push|functions\s+deploy|secrets\s+set)/i,
    /docker\s+push/i,
  ];

  if (criticalPatterns.some((re) => re.test(cmd))) {
    emit({
      decision: 'force_ask',
      reason: 'Operação crítica no workspace SFBJJ (push, reset, deploy ou alteração de banco). Confirme explicitamente antes de executar.',
    });
    process.exit(0);
  }
}

emit({ decision: 'allow' });
