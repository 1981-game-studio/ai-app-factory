# PassportKit — Google Play release preparation
Issue #29. Draft for the offline production variant only; not a published listing or a completed compliance declaration.

## Store copy
English title: PassportKit: ID Photo
Short description: Crop passport and ID photos and prepare printable sheets offline.
Full description: Prepare photos using framing and head-size guides, local face-pose hints, and country-specific print templates. Export JPEG photos or printable JPEG/PDF sheets. Photos are processed on your device. Official modes do not replace backgrounds. Check current official requirements before submitting; acceptance is not guaranteed. PassportKit is independent and not affiliated with any government.

Korean title: PassportKit 여권사진
Short description: 여권·증명사진을 편집하고 인쇄용 JPG와 PDF를 기기에서 만들어요.
Full description: 사진 구도와 얼굴 크기 가이드를 활용해 여권·증명사진을 준비하세요. 한국 온라인 및 인쇄 규격, 미국·일본 인쇄용 템플릿과 일반 증명사진을 지원합니다. 사진은 기기에서 처리하며 JPG 또는 인쇄용 PDF로 저장할 수 있습니다. 공식 규격 모드에서는 배경을 변경하지 않습니다. 제출 전 공식 요건을 확인하세요. 사진의 접수 여부를 보장하지 않으며 정부 기관과 관련 없는 독립 앱입니다.

## Privacy policy draft
The offline production variant processes selected or captured photos locally for framing, pose hints and export. Camera access is requested for capture; legacy storage access on Android 8–9 is used for saving images. Exported photos remain in the chosen gallery or document provider until deleted by the user. Explicit sharing or selection of an external provider may transfer data under that provider's policies. The production manifest removes Internet, network-state and advertising ID permissions and disables backup. Verify the final merged manifest, dependencies and runtime behavior before declaring no collection or sharing in Play Console. Test-ad variants are excluded from this declaration. No live ads or billing are authorized here. Owner must supply developer identity, contact email and public policy URL before publication.

## Acceptance evidence (all pending unless independently verified)
- [ ] Record exact main SHA, release AAB artifact and CI run; verify 16 KB alignment, version and package ID.
- [ ] Authorized upload-key signing; verify signed bundle and certificate without exposing secrets.
- [ ] Real device: capture, denied permission, rotation/fold, import EXIF, crop, guides, all templates, gallery save, share, PDF dimensions and offline behavior.
- [ ] Actual screenshots of Photo, Edit and Save with synthetic or consented non-sensitive sample images; check light/dark, large font and five locales.
- [ ] Store icon, feature graphic, screenshots and localized copy reviewed by owner; no misleading official affiliation.
- [ ] Verify current Play policy, target API, data safety, content rating, ads declaration and account-specific testing eligibility in Console.
- [ ] Publish privacy policy with owner contact and verify public URL.
- [ ] Internal/closed test as applicable, record tester feedback and crash/ANR results.
- [ ] Owner approves production submission; dashboard reflects verified state only.

Do not upload or publish, activate live ads, or mark release-ready based on this draft. Reassess privacy and consent if monetization changes.
