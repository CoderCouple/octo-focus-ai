import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ChangeEventsService } from "../common/change-events.service";
import { EmailService } from "../common/email.service";
import { PermissionsService } from "../common/permissions.service";
import { SlugService } from "../common/slug.service";
import { DatabaseModule } from "../db/database.module";
import { AiRunsModule } from "./ai-runs.module";
import { AuditModule } from "./audit.module";
import { CanvasesModule } from "./canvases.module";
import { CliTokensModule } from "./cli-tokens.module";
import { ComponentResourceModule } from "./component-resource.module";
import { ComponentsModule } from "./components.module";
import { CompositionsModule } from "./compositions.module";
import { DeepgramModule } from "./deepgram.module";
import { EngagementModule } from "./engagement.module";
import { FigureResourceModule } from "./figure-resource.module";
import { FollowsModule } from "./follows.module";
import { HealthModule } from "./health.module";
import { MeModule } from "./me.module";
import { MeetingsModule } from "./meetings.module";
import { PagesModule } from "./pages.module";
import { PreferencesModule } from "./preferences.module";
import { ProjectPanePrefsModule } from "./project-pane-prefs.module";
import { ProjectsModule } from "./projects.module";
import { TransformationsModule } from "./transformations.module";
import { PublicModule } from "./public.module";
import { PublishModule } from "./publish.module";
import { SharingModule } from "./sharing.module";
import { TranscriptionModule } from "./transcription.module";
import { WorkspacesModule } from "./workspaces.module";

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    HealthModule,
    MeModule,
    PreferencesModule,
    WorkspacesModule,
    ProjectsModule,
    PagesModule,
    CanvasesModule,
    MeetingsModule,
    DeepgramModule,
    ComponentsModule,
    ComponentResourceModule,
    CompositionsModule,
    TransformationsModule,
    ProjectPanePrefsModule,
    FigureResourceModule,
    SharingModule,
    TranscriptionModule,
    PublishModule,
    PublicModule,
    AiRunsModule,
    AuditModule,
    CliTokensModule,
    EngagementModule,
    FollowsModule,
  ],
  providers: [ChangeEventsService, PermissionsService, SlugService, EmailService],
  exports: [ChangeEventsService, PermissionsService, SlugService, EmailService],
})
export class AppModule {}
