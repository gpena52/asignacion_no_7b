import "dotenv/config";
import Client from "ssh2-sftp-client";

class Affiliation {
    constructor(
        public nationalId: string,
        public plan: string,
        public status: string,
        public affiliationDate?: Date
    ) { }
}

async function getAllFiles(): Promise<Affiliation[]> {

    const sftp = new Client();

    await sftp.connect({
        host: process.env.SFTP_HOST!,
        port: Number(process.env.SFTP_PORT),
        username: process.env.SFTP_USERNAME!,
        password: process.env.SFTP_PASSWORD!
    });

    const dir = "/"

    const entries = await sftp.list(dir);
    entries.sort((a, b) => b.modifyTime - a.modifyTime);

    const files: string[] = entries.map(entry => `${dir}${entry.name}`);
    const data: Affiliation[] = [];

    for (const file of files) {
        const buffer = await sftp.get(file) as Buffer;

        const json = JSON.parse(buffer.toString("utf8")) as Affiliation;
        data.push(json)
    }

    sftp.end();

    return data;
}

async function main(): Promise<void> {
    const data = await getAllFiles();

    const formatter = new Intl.DateTimeFormat("es-DO", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });

    console.table(data.map(row => ({
        "Cedula": row.nationalId,
        "Plan": row.plan,
        "Estatus": row.status,
        "Fecha de Afiliación": row.affiliationDate ? formatter.format(new Date(row.affiliationDate)) : "N/A",
    })))
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});