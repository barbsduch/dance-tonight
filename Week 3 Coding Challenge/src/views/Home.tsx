"use client";

import NextLink from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import { SignedInOnly } from "@/components/Guards";
import { ContentPage } from "@/components/ui";
import type { Account } from "@/lib/auth/types";
import { linkHref, linkLabel } from "@/lib/helpers";
import { CITIES, DANCE_LEVELS, DANCE_STYLES, ORGANISER_ROLES, labelFor, labelsFor } from "@/lib/options";
import { color } from "@/theme/tokens";

const NOT_ADDED = "Not added";

function SummaryList({ rows }: { rows: { term: string; value: React.ReactNode }[] }) {
  return (
    <Box component="dl" sx={{ m: 0, display: "grid", gap: 2 }}>
      {rows.map((r) => (
        <Box key={r.term}>
          <Typography component="dt" variant="h3">
            {r.term}
          </Typography>
          <Typography component="dd" sx={{ m: 0, color: r.value === NOT_ADDED ? "text.secondary" : "text.primary" }}>
            {r.value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function ComingSoon({ children }: { children: React.ReactNode }) {
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Coming soon"
      sx={{ p: 3, bgcolor: color.surface.soft, borderColor: color.border.hairline, display: "flex", gap: 1.5 }}
    >
      <InfoOutlined aria-hidden="true" sx={{ mt: "2px" }} />
      <Typography>{children}</Typography>
    </Paper>
  );
}

function HomeGrid({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  return (
    <Box sx={{ display: "grid", gap: 3, alignItems: "start", gridTemplateColumns: { xs: "1fr", md: "7fr 5fr" } }}>
      {main}
      {side}
    </Box>
  );
}

// FR-10
function DancerHome({ account }: { account: Account }) {
  const p = account.dancer!;
  const nothing = p.styles.length === 0 && !p.level && !p.city;
  return (
    <ContentPage>
      <Typography variant="h1" sx={{ fontSize: { xs: "1.5rem", sm: "1.75rem" }, mb: 4 }}>
        Welcome to Dance Tonight
      </Typography>
      <HomeGrid
        main={
          <Card component="section" aria-labelledby="prefs-title">
            <CardContent sx={{ p: 3, "&:last-child": { pb: 3 } }}>
              {nothing ? (
                <>
                  <Typography variant="h2" id="prefs-title" sx={{ mb: 1 }}>
                    Tell us what you dance
                  </Typography>
                  <Typography sx={{ color: "text.secondary", mb: 3 }}>
                    Add your dances, level and city so we can show nights that suit you.
                  </Typography>
                  <Button variant="contained" component={NextLink} href="/account/edit">
                    Add your preferences
                  </Button>
                </>
              ) : (
                <>
                  <Typography variant="h2" id="prefs-title" sx={{ mb: 2 }}>
                    Your dance preferences
                  </Typography>
                  <SummaryList
                    rows={[
                      { term: "Styles", value: labelsFor(DANCE_STYLES, p.styles) || NOT_ADDED },
                      { term: "Level", value: labelFor(DANCE_LEVELS, p.level) ?? NOT_ADDED },
                      { term: "City", value: labelFor(CITIES, p.city) ?? NOT_ADDED },
                    ]}
                  />
                  <Button variant="outlined" component={NextLink} href="/account/edit" sx={{ mt: 3 }}>
                    Edit preferences
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        }
        side={<ComingSoon>Browsing nights is coming soon.</ComingSoon>}
      />
    </ContentPage>
  );
}

// FR-11
function OrganiserHome({ account }: { account: Account }) {
  const o = account.organiser!;
  return (
    <ContentPage>
      <Typography variant="h1" sx={{ fontSize: { xs: "1.5rem", sm: "1.75rem" }, mb: 4, overflowWrap: "anywhere" }}>
        Hi {o.public_name}
      </Typography>
      <HomeGrid
        main={
          <Card component="section" aria-labelledby="profile-title">
            <CardContent sx={{ p: 3, "&:last-child": { pb: 3 } }}>
              <Typography variant="h2" id="profile-title" sx={{ mb: 2 }}>
                Your organiser profile
              </Typography>
              <SummaryList
                rows={[
                  { term: "Name", value: o.public_name || NOT_ADDED },
                  { term: "What you do", value: labelsFor(ORGANISER_ROLES, o.roles) || NOT_ADDED },
                  { term: "City", value: labelFor(CITIES, o.city) ?? NOT_ADDED },
                  {
                    term: "Link",
                    value: o.public_link ? (
                      <Link href={linkHref(o.public_link)} target="_blank" rel="noopener noreferrer" sx={{ overflowWrap: "anywhere" }}>
                        {linkLabel(o.public_link)}
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </Link>
                    ) : (
                      NOT_ADDED
                    ),
                  },
                ]}
              />
              <Button variant="outlined" component={NextLink} href="/account/edit" sx={{ mt: 3 }}>
                Edit profile
              </Button>
            </CardContent>
          </Card>
        }
        side={
          <ComingSoon>
            Posting nights is coming soon. You&rsquo;ll paste a link to a post you&rsquo;ve already made, then confirm with
            one tap on the day.
          </ComingSoon>
        }
      />
    </ContentPage>
  );
}

export function HomeView() {
  return (
    <SignedInOnly need="onboarded">
      {(account) =>
        account.profile.account_type === "dancer" ? <DancerHome account={account} /> : <OrganiserHome account={account} />
      }
    </SignedInOnly>
  );
}
