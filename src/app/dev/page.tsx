import packageJson from "../../../package.json";
import { connection } from "next/server";
import { getEmailTestSettings } from "@/features/dev/lib/emailTest";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { DevEmailPanel } from "./DevEmailPanel";
import { DevCreateUserForm } from "./DevCreateUserForm";
import { DevMenuTransferPanel } from "./DevMenuTransferPanel";
import { DevSeedPanel } from "./DevSeedPanel";
import { DevUsersList } from "./DevUsersList";
import "./DevPage.Styles.scss";

export default async function DevPage() {
    await connection();
    const emailTest = getEmailTestSettings();
    const dictionary = getDictionary(defaultLocale);
    return (
        <main className="dev-page">
            <h1>Dev</h1>
            <p className="dev-page__version">
                Application version: {packageJson.version}
            </p>
            <DevSeedPanel />
            {emailTest.enabled && (
                <DevEmailPanel
                    labels={dictionary.devEmail}
                    requiresKey={emailTest.requiresKey}
                />
            )}
            <DevMenuTransferPanel />
            <DevCreateUserForm />
            <DevUsersList />
        </main>
    );
}
