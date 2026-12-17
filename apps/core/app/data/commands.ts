// Copy-ready commands for one systemd unit, run from Ommi's laptop through the `ssh vps` tunnel alias.
// situs and core read .env from their workspace, which deploy copies from /srv/<unit>/.env; products read /srv/<unit>/app/.env.
const WORKSPACE: Record<string, string> = { situs: 'apps/site', core: 'apps/core' }

export function commands(unit: string): { label: string; command: string }[] {
  let ws = WORKSPACE[unit]
  let env = ws ? `/srv/${unit}/.env` : `/srv/${unit}/app/.env`
  let apply = ws ? ` && sudo install -m 600 -o ${unit} -g ${unit} ${env} /srv/${unit}/app/${ws}/.env` : ''
  return [
    { label: 'Log langsung', command: `ssh vps 'sudo journalctl -u ${unit} -f'` },
    { label: 'Restart', command: `ssh vps 'sudo systemctl restart ${unit}'` },
    { label: 'Ubah env lalu restart', command: `ssh -t vps 'sudo nano ${env}${apply} && sudo systemctl restart ${unit}'` },
  ]
}
