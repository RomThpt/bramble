import { Trans, useLingui } from "@lingui/react/macro";
import { BellRing, ExternalLink, Heart } from "lucide-react";
import { usePlatform } from "../../../../context/PlatformContext";
import { usePrefs } from "../../../../hooks/usePrefs";
import { buttonClasses } from "../../../components/ui/button";
import { Toggle } from "../../../components/ui/toggle";
import { SUPPORT_URL } from "../../../support-ask";
import { Row, Section } from "./primitives";

/**
 * About tab: Donate, to bramble.sh/donate, and the switch for the vault list's ask. Not on iOS
 * (docs/support-ask.md).
 */
export function SupportSection() {
	const { t } = useLingui();
	const { target } = usePlatform();
	const { prefs, update } = usePrefs();
	const url = SUPPORT_URL[target];
	if (!url) return null;

	return (
		<Section icon={<Heart className="w-4 h-4 text-primary" />} title={t`Support`}>
			<Row
				icon={<Heart className="w-4 h-4 text-primary" />}
				title={t`Support Bramble`}
				subtitle={t`Bramble is free and open source. A tip helps keep it going.`}
			>
				{/* An anchor: the extension opens it in a new tab, the apps in the browser. */}
				<a
					href={url}
					target="_blank"
					rel="noreferrer noopener"
					className={buttonClasses({ variant: "primary", size: "sm" })}
				>
					<Trans>Donate</Trans>
					<ExternalLink className="w-3.5 h-3.5" />
				</a>
			</Row>
			<Row
				icon={<BellRing className="w-4 h-4 text-primary" />}
				title={t`Remind me every 90 days`}
				subtitle={t`Asks once on the vault list.`}
			>
				<Toggle
					checked={prefs.supportAskEnabled}
					label={t`Remind me every 90 days`}
					onChange={(on) => void update("supportAskEnabled", on)}
				/>
			</Row>
		</Section>
	);
}
