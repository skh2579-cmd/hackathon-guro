import { Container } from "@/components/common/Container";
import { LinkButton } from "@/components/common/LinkButton";
import { SectionHeading } from "@/components/common/SectionHeading";
import { PROCESS_STEPS } from "@/constants/company";

// 제작 과정 — 실제 순서이므로 단계 번호 표시
export function ProcessSummary() {
  return (
    <section className="bg-secondary py-20 md:py-32">
      <Container className="flex flex-col gap-14">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading en="From inquiry to delivery." title="제작 과정" description="견적 문의부터 출고까지 8단계로 진행됩니다." />
          <LinkButton href="/process" variant="outline" className="self-start md:self-auto">
            제작 과정 자세히 보기
          </LinkButton>
        </div>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
          {PROCESS_STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/15 font-display text-base text-primary">{i + 1}</span>
              <p className="text-base font-semibold text-primary md:text-lg">{step.title}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
