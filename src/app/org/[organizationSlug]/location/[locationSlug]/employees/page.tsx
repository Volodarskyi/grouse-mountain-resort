import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";

export default function StaffModulePage() {
    return (
        <main style={{ padding: 32 }}>
            {
                getDictionary(defaultLocale).ownerDashboard.moduleCatalog
                    .employees.title
            }
        </main>
    );
}
