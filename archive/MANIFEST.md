# MANIFEST · bảng đường dẫn cũ sang mới (dọn dẹp 30/10/2026, bản 8.0.10)

*Mỗi dòng là một file của project trước khi dọn dẹp (101 file): đường dẫn cũ, số byte, mã sha256 bản gốc, việc đã làm và chỗ tìm ở bản mới. Muốn kiểm một file đã gộp: lấy nội dung giữa hai dòng `<!-- BEGIN FILE: ... -->` và `<!-- END FILE: ... -->`, **bỏ đúng một dấu xuống dòng nằm ngay trước dòng END** (và bỏ hai dòng khung mã nếu là file không phải .md), tính sha256, so với cột thứ ba.*

Tổng: 17 không đổi, 9 đã sửa, 60 đã gộp, 15 đã xoá (mã v6). Bản sao lưu đầy đủ 101 file nằm ngoài project: `SNAPSHOT_BEFORE_thaiput_project.tar.gz`.

| Đường dẫn cũ | Byte | sha256 bản gốc | Việc đã làm | Chỗ tìm ở bản mới | Ghi chú |
|---|---|---|---|---|---|
| `docs/CHANGELOG.md` | 2062 | `bd3fefc1773e58a091aa32987424823b601484e150c5b385468abbb3560a0540` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `docs/CHANGELOG.md`) |  |
| `docs/DEVELOPER_GUIDE.md` | 5376 | `d2ba7c700505b84cf9dd7f129e6858ddda24d451bd079825f96a09f0a5b5fe7e` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `docs/DEVELOPER_GUIDE.md`) |  |
| `docs/HOTFIX_v6.0.1.md` | 4371 | `03fa775652c1de3db066ede4ef90fa4afc01be97566cc081702c5451480f1f38` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `docs/HOTFIX_v6.0.1.md`) |  |
| `docs/README.md` | 3004 | `156d616712764227d4a0de8a31227125dcf98914c2e471c2ea5e0248314ca317` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `docs/README.md`) |  |
| `docs/TAI_LIEU_TONG_HOP_v6.0.md` | 24103 | `5009a858f3b7740f28e9c038371f14f689a7773a32212c633c5c6e2b6bec01d1` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `docs/TAI_LIEU_TONG_HOP_v6.0.md`) |  |
| `src/Archive.gs` | 4590 | `08ebcfc90526c3726d79f181c2b818e4d422319c3940a7e553de34496793aaf7` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Lưu trữ v6; v8 có Archive.gs riêng. |
| `src/Attendance.gs` | 5748 | `855420135f1f46406a2bdcacaf8d6faaa0079dba10c07c33722c5bfcead5a7d5` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Điểm danh v6; v8 có Sessions.gs. |
| `src/Config.gs` | 4126 | `1f59c978d862bcff0bde55f5e7ceb0d49cb43a7884f4d68799f1872ef05a8bf3` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Cấu hình v6 (VERSION 6.0.1); v8 có Config.gs riêng. |
| `src/FormLink.gs` | 21466 | `96316f359449387423a67952bc562256d850c54b60d78e7ba56199a4b906656c` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Liên kết Google Form v6; v8 bỏ Google Form. |
| `src/FormUpdater.gs` | 5920 | `0ffa9b164b7075e81252ec504c50f2939dd9f52bfe5554b5c380a1d319f3bf8f` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Cập nhật Google Form v6; v8 bỏ Google Form. |
| `src/Helpers.gs` | 8546 | `8956fd392ac106b242af40da2061678d114f2064fd7edcea28480721bf6173c1` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Mã v6, v8 có Time.gs, Db.gs thay thế. |
| `src/Main.gs` | 12919 | `00c1e5c32df8321c837923543d544f4ffa85b739d017827a3cd8bdf535d53a97` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Mã v6 gắn vào file Sheets v6 + Google Form. v8 không gọi hàm nào của file này. |
| `src/MeetIntegration.gs` | 19183 | `39071c4c570e04cc87af82bc3a9f2ddfcb7a46020aba8db89a2ce55ff4d253d9` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Tạo Meet v6; v8 có CalendarSync.gs. |
| `src/Quota.gs` | 4411 | `af3a92fe0237a1509c6a03bc056f563535afa1e834a4c21248caff2fc4f925f6` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Hạn mức v6 theo CHECK_SLOT; v8 dùng Booking.gs và Packages.gs. |
| `src/Registration.gs` | 4605 | `de3ad8ef5eb4fdc1b42cdbdf5ff5977610312bd9ed96b7ed7d87b276500f34bf` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Đăng ký v6 qua Form; v8 có Registration.gs riêng. |
| `src/Setup.gs` | 36339 | `eb2f41023aa47d1b3699844b1bb5fd3f3cb72d62d85a04a0272f12ebbe6bd822` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Mã cài đặt v6; v8 có Setup.gs riêng bên trong Code.gs. |
| `src/WeeklyMaintenance.gs` | 4908 | `f6f6d8bb5ac02acd173f67359b5e0b685aeea8ca80745d323a7c4420799d6d80` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Bảo trì tuần v6; v8 có Jobs.gs và Maintenance.gs. |
| `src/appsscript.json` | 638 | `f6dab1e38b922a71b21e036d8538d10cf61281d1bead8ab5c885ffb3528ebf69` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Manifest v6 (có quyền forms); v8 dùng v8/dist/appsscript.json. |
| `templates/THAIPUT_MAIN_v6.0.md` | 9738 | `f994c323a45cc2266a784e736eff2dcd287efbfd81b49b02326a7a2a3ae443f4` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `templates/THAIPUT_MAIN_v6.0.md`) |  |
| `templates/THAIPUT_REGISTRATION_v6.0.md` | 2278 | `5552479a7cc4dd52b17f2bdd0a1b1881eb85b0d1fd4076b37880ffddea614d51` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `templates/THAIPUT_REGISTRATION_v6.0.md`) |  |
| `templates/THAIPUT_TUTOR_v6.0.md` | 13072 | `ae6fb0bd5e25fa004b158f5ad937741e6bc8c8aa3b3f5fc7b1a53624076036ba` | MERGED | `v8/archive/V6_HO_SO_CU.md` (giữa dấu BEGIN FILE và END FILE của `templates/THAIPUT_TUTOR_v6.0.md`) |  |
| `test/formlink.test.js` | 12596 | `f42ef4e8056b3f080bf48a8b6671093163215a62eee3b4e2157c1bdb0d7bad92` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Test v6 của FormLink.gs. |
| `test/harness.js` | 25297 | `a9d50ec6ecc3f0bd67041086bb3319e2c104685e03c86b82e9a7ab231a481cba` | DELETED | không còn trong project (lấy lại từ file sao lưu) | Bộ test v6 nạp 11 file v6. Tên trùng với test/harness.js của v8 trong repo thật nhưng không phải cùng file. |
| `v8/BACKLOG.md` | 7359 | `282ea9c3c2e10e68c4f1e2850e269a006b6083f4a92a3467356f2eebc61bd536` | EDITED | `v8/BACKLOG.md` | sha256 sau khi sửa: ef0ef61a2824ae83dddc9bc5c5f8d3e9d1447fd9b1088c8cac0e4337eaeacc30 |
| `v8/CLAUDE.md` | 19940 | `5ad42d1c75207f116c0f1b564dd33e55ae33bf0e63dc896b1d86f380c1278292` | EDITED | `v8/CLAUDE.md` | sha256 sau khi sửa: c4b967e75a69ab9c6c8460e4a52dad66c09257da7f657a5b018967d893f91f2c |
| `v8/HUONG_DAN_PHAT_HANH.md` | 8814 | `1c91036e185b07f9e34b1fdf92765b9cf45969e725a8e0e17c12dd1d74dcf21b` | UNCHANGED | `v8/HUONG_DAN_PHAT_HANH.md` |  |
| `v8/HUONG_DAN_THU_TAI.md` | 7148 | `354bcd10be5dd5d31c2159d674f4abd6dc6738384a55ceececea444ff15d46e4` | UNCHANGED | `v8/HUONG_DAN_THU_TAI.md` |  |
| `v8/HUONG_DAN_TRIEN_KHAI_WORKSPACE.md` | 45572 | `fde60f36b89dd7c178505e5148957d783d966ae037f3bf4cee93855f889ec148` | UNCHANGED | `v8/HUONG_DAN_TRIEN_KHAI_WORKSPACE.md` |  |
| `v8/HUONG_DAN_VAN_HANH.md` | 43255 | `bf897f2b33b7d0ac2885a98bf5ae8e5bc110e01bd635a9bd62e4f4fd3d0b2fe8` | UNCHANGED | `v8/HUONG_DAN_VAN_HANH.md` |  |
| `v8/PHAN_TICH_BAO_GIA_DEV.md` | 15183 | `1776156121c4cbc528153fdfca98323440faa96720e2d480ad245a9135cab66d` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/PHAN_TICH_BAO_GIA_DEV.md`) |  |
| `v8/PROGRESS.md` | 23253 | `e443fd50c90003b7942ff9c428ae316932e4a139dc4ef4c576b74bd0b80c04bb` | EDITED | `v8/PROGRESS.md` | sha256 sau khi sửa: 21ba008601e1506ee7e69657dcca3dc55cf32da4a10ec2bb48e603a94c94b67f |
| `v8/README.md` | 1855 | `477676edf6eacb4fd565bc1ef2f71ad19c1030de38837e549b5ed3184b9b251a` | EDITED | `v8/README.md` | sha256 sau khi sửa: 3158101920fbabc5a1f0a4e72096dd992ace42925f0d3f8409d9aa0d2109e59e |
| `v8/THIET_KE_GIAO_DIEN.md` | 3295 | `43ceec8412bf62ef40d06ece6c81079e2ec69bcf025a50bc62b9611e9229c9ef` | UNCHANGED | `v8/THIET_KE_GIAO_DIEN.md` |  |
| `v8/dist/Code.gs` | 597678 | `e6076223e1b7a2840b6c557280dbc9c85de65d04e8bc87ae1d18c9d5e7709e51` | EDITED | `v8/dist/Code.gs` | sha256 sau khi sửa: 7519e2782d65c94eceab6173032845b0aa29286fa7819d39b831a5fd5b7cf0e6 |
| `v8/dist/Index.html` | 178652 | `7de1642ae11f1bd1e3f63c7509577baf1adbf6f7726948ba5ee10453c40e2bed` | UNCHANGED | `v8/dist/Index.html` |  |
| `v8/dist/appsscript.json` | 721 | `e1036fff15c5efb83b6b7b6572d6d6bef2dd69195261b9239ea56997b26e8cd7` | UNCHANGED | `v8/dist/appsscript.json` |  |
| `v8/dist_google_login/GoogleLogin.gs` | 3186 | `f06941c0924d9b7df39d54d39562fa636f0a69179bf0f1156fc580d4d032d462` | UNCHANGED | `v8/dist_google_login/GoogleLogin.gs` |  |
| `v8/dist_google_login/appsscript.json` | 177 | `9ed4e37d9b2a942c64086ff84e319d56785828864b253f8449c0e3b550d389a3` | UNCHANGED | `v8/dist_google_login/appsscript.json` |  |
| `v8/docs/00_DOC_TRUOC_GIAI_THICH.md` | 10483 | `b7f46b2da3ae935df00d72d45bab6d400ff90bfb1bb9e9f3613e88ee68a11be8` | MERGED | `v8/archive/V7_SPEC_CU.md` (giữa dấu BEGIN FILE và END FILE của `v8/docs/00_DOC_TRUOC_GIAI_THICH.md`) |  |
| `v8/docs/01_QUYET_DINH_50_CAU.md` | 16571 | `4c609d60beeab08e8f288e9165c4e1705da2514d48cf52ef4266870202b28888` | UNCHANGED | `v8/docs/01_QUYET_DINH_50_CAU.md` |  |
| `v8/docs/02_PLAN_CODE.md` | 29984 | `23122741af9fb382f38c4624c404857734aab4a49d2f7a5d3f08bd7ce66c7303` | EDITED | `v8/docs/02_PLAN_CODE.md` | sha256 sau khi sửa: c8420b64c12a61a2f1e4c4ff12d85852da84df0bdec7847f5a2ae52d94a14dbb |
| `v8/docs/03_KICH_BAN_TEST_40.md` | 15462 | `3707bd472cc0dcf2a8ada90cde7a5824a3edcc49caf217a18c6edb49a10de5a1` | UNCHANGED | `v8/docs/03_KICH_BAN_TEST_40.md` |  |
| `v8/docs/04_CHECKLIST.md` | 11413 | `4d09968278593da839ea6ce29d5c220ee8ac5c25e2f1d6666de17a3b163b47fc` | UNCHANGED | `v8/docs/04_CHECKLIST.md` |  |
| `v8/docs/05_CLAUDE.md` | 4389 | `685c27e86ec69d18a3af0fdf470322fc0d7dae8ae3afed024467860c50dca8f2` | MERGED | `v8/archive/V7_SPEC_CU.md` (giữa dấu BEGIN FILE và END FILE của `v8/docs/05_CLAUDE.md`) |  |
| `v8/docs/06_HUONG_DAN_TEN_MIEN_WORKSPACE.md` | 12568 | `733562717136f3c19518486edaa58b9766291ed0108b3f261fc29a6321c996ff` | UNCHANGED | `v8/docs/06_HUONG_DAN_TEN_MIEN_WORKSPACE.md` |  |
| `v8/history/CHANGELOG_GIAO_DIEN_19_10.md` | 3885 | `a51c1326c0eeb8bebd0c31fd7c780e29d6f7a4c04c896ceb711e4dd5e3d41ef6` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHANGELOG_GIAO_DIEN_19_10.md`) |  |
| `v8/history/CHUNK1_GIAI_THICH.md` | 6694 | `a946f2e384c2cfe17f74cdb440d7b0b2c40526e2b7795b5e42da3bcd42972a0d` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK1_GIAI_THICH.md`) |  |
| `v8/history/CHUNK2_GIAI_THICH.md` | 6465 | `195d8e90abb5904760a375bbd2fe65feda7d9e3088d09ae7f1dffeaca824a05d` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK2_GIAI_THICH.md`) |  |
| `v8/history/CHUNK3_GIAI_THICH.md` | 6903 | `c1d6dd211b8d391afa43b27018e1a78275e06628f0af65bb6507b691e969efdc` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK3_GIAI_THICH.md`) |  |
| `v8/history/CHUNK4_GIAI_THICH.md` | 8434 | `a6d7faa649e9cab3e6a1ae7921c592efe33aa23c657192e38cd44b2f727f8611` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK4_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5A_GIAI_THICH.md` | 5518 | `37ee01aaecf814f08ccfc3c47d1c7be98c2b3967b8169d908a653a776602037f` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5A_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5B_GIAI_THICH.md` | 4943 | `48f1a7f3cb9a6c074bb6941ff100b8ec6a59d4aea4f586f69ee22213fc78d191` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5B_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5C_GIAI_THICH.md` | 6540 | `86c9801578615593522b0422d39c00a50c7bea5e46ca275b15a6d78cc7f7d32e` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5C_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5D_GIAI_THICH.md` | 7533 | `6324e7bb28e437631d1302027d1729d23468b404b122b483c0a08e079533498b` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5D_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5E_GIAI_THICH.md` | 6301 | `2493b5adbae8bb530a817ebf77664637b02a61a77860e5c9f1eae090caa55573` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5E_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5F_GIAI_THICH.md` | 10420 | `993a903a683607fc6354823b60320542689dd3fadc6a6e699e1cc5ffc1655d09` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5F_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5G_GIAI_THICH.md` | 18580 | `cb6f0826a7b9d3e46c5557b84b15d5ff0098d8cfc2d9581820897a857785c261` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5G_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5H_GIAI_THICH.md` | 13447 | `897c0257655a4968374925d9c93c24cb0d0ce1d407a0035d8af2277b27d4d515` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5H_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5I_GIAI_THICH.md` | 15889 | `d8a9d29c3119afd915aa40c280da32f78d46e27c69f4da04787764096136e8c0` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5I_GIAI_THICH.md`) |  |
| `v8/history/CHUNK5_GIAI_THICH.md` | 7751 | `0dbf5b696ddac7af23fe2dfb006cfd9ab8835505bee284a9df4e92f9af2be86a` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/CHUNK5_GIAI_THICH.md`) |  |
| `v8/history/GIAI_THICH_TONG_HOP_5A_5G.md` | 9811 | `44666a04f14cfb70c722974f03504f1f92262a2315691e99dd0a75810148441f` | MERGED | `v8/archive/GIAI_THICH_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/GIAI_THICH_TONG_HOP_5A_5G.md`) |  |
| `v8/history/KIEN_TRUC_CHUYEN_GIA_A.md` | 60792 | `d31ba03767630fb4c7c02a58c848c89fe2fad0912f10d1314b352416a7c1d414` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/KIEN_TRUC_CHUYEN_GIA_A.md`) |  |
| `v8/history/KIEN_TRUC_CHUYEN_GIA_B.md` | 59068 | `a23e0bfd456bc9e58988ebc6c63c88da4fbf2472d1bec7fe2e3ceedf0886ae55` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/KIEN_TRUC_CHUYEN_GIA_B.md`) |  |
| `v8/history/TU_VAN_15_10.md` | 16176 | `815c99f03c90f22a1ad3c2552384501d6c6419eb4d574125f429acd612d31347` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/TU_VAN_15_10.md`) |  |
| `v8/history/TU_VAN_GIAM_SAT_16_10.md` | 7791 | `49dc7090204d58e8e602afcca6193e8eb500b2dedcc929cbd142e8f771b3dcf6` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/TU_VAN_GIAM_SAT_16_10.md`) |  |
| `v8/history/TU_VAN_KIEN_TRUC_16_10.md` | 27760 | `31e7d1dae9d8331d959f4a49832019ce1e9da86fb84d4236986310f95037a0f7` | MERGED | `v8/archive/TU_VAN_VA_KIEN_TRUC.md` (giữa dấu BEGIN FILE và END FILE của `v8/history/TU_VAN_KIEN_TRUC_16_10.md`) |  |
| `v8/loadtest/browser.js` | 5023 | `b89aebe5d38e3b3e393ecf1e24bac3368e7f4603dcbc3de8bf79917de9f2c147` | UNCHANGED | `v8/loadtest/browser.js` |  |
| `v8/loadtest/run.js` | 9425 | `8ee8ab288f356da2c0e1c21aa4d2dc89c741895082391d34728b418cc5c6511d` | UNCHANGED | `v8/loadtest/run.js` |  |
| `v8/plan/KE_HOACH_5J_5P.md` | 15881 | `aaf805296faf435e7af605701ba877437a29b7438b59582ee70f6fd75b6813a8` | EDITED | `v8/plan/KE_HOACH_5J_5P.md` | sha256 sau khi sửa: 874d58fbefd3e9490351fc3656b50ecaffda0f92da3fec8ad6d59e12848b1b8c |
| `v8/plan/KE_HOACH_SAU_GO_LIVE.md` | 9956 | `bec093ba265724cbeca3769a78a57fe112b86f42e60fc2c3068ed5996a287c76` | EDITED | `v8/plan/KE_HOACH_SAU_GO_LIVE.md` | sha256 sau khi sửa: 96a2a8da71cb541f1c1528f27f6a393834552ced9dcefddb8225e0c8b1f82d6c |
| `v8/plan/LO_TRINH_V8_TOI_CUOI.md` | 4557 | `ecc4edb7f87a33046acd5792bb9136abd1dd863c02cc2dface8d58bf356bd6a5` | EDITED | `v8/plan/LO_TRINH_V8_TOI_CUOI.md` | sha256 sau khi sửa: 38c36fada5e90d406250b5bedbc623c0c2ef11841d37e589a7b755ed0566465a |
| `v8/plan/TRA_LOI_29_10.md` | 4483 | `9a6877e4b63c9393bfda931d7c23b9804bcd6d41f8747f28ab2b675924ca939b` | UNCHANGED | `v8/plan/TRA_LOI_29_10.md` |  |
| `v8/plan/TU_VAN_BU_BUOI.md` | 15007 | `a73a62822381a24339e39ef0dfb04b9cbb8cd29bf345b22eafc144fd3803e33a` | UNCHANGED | `v8/plan/TU_VAN_BU_BUOI.md` |  |
| `v8/reports/REPORT_CHUNK3.md` | 7255 | `18c98532ae94266ea3ada9511ce62a38c30f0e3eed77743db1be4ee533d60b2f` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK3.md`) |  |
| `v8/reports/REPORT_CHUNK4.md` | 12028 | `32777cbc4cea074edffb3d81e66281f03b5f34712abd3cd7ef840b0bbb5883ef` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK4.md`) |  |
| `v8/reports/REPORT_CHUNK5.md` | 17198 | `00628b5d6f603220a14c6e39bed3381f36c09fcc7ef979157c527ad00f9cae1e` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5.md`) |  |
| `v8/reports/REPORT_CHUNK5A.md` | 15248 | `04f45af3d73ae6dcd424b823e8dfb691090265c13f61cf4bb32db09ab4cbcd72` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5A.md`) |  |
| `v8/reports/REPORT_CHUNK5B.md` | 4061 | `a86a8204e62282557e4ad203067faf1d38dd3d9d233f6c44333809beef568524` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5B.md`) |  |
| `v8/reports/REPORT_CHUNK5C.md` | 19166 | `99a62ece04c2651aa0c961e1fdfbacf6286a1407482fc2277559bb5c38a1ca1f` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5C.md`) |  |
| `v8/reports/REPORT_CHUNK5D.md` | 6987 | `79d35e161dd92d4e5ad0b829b3b79e83425ac66a390f7297f7c6e105ff021ca0` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5D.md`) |  |
| `v8/reports/REPORT_CHUNK5E.md` | 28367 | `4707d9e984a92541caa2da10ce100aed92b2ab47e4934647c23ae816d36381ef` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5E.md`) |  |
| `v8/reports/REPORT_CHUNK5F.md` | 36678 | `843ad54fc4a88d6324129d8699c5364ee8dad3dc58254d6b7821a4d6aa6fea86` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5F.md`) |  |
| `v8/reports/REPORT_CHUNK5G.md` | 39787 | `be9a71c70fba0d702a9e6371dcc5350f69f07f916629ecbc1fa4c0086a1e31bc` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5G.md`) |  |
| `v8/reports/REPORT_CHUNK5H.md` | 40299 | `7979ff560e1dc3cd3946e54f79a5b53a492d4a942953455029b6fa8c821ab78a` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5H.md`) |  |
| `v8/reports/REPORT_CHUNK5I.md` | 44983 | `2a0a763cb49e2043a389fb2d8d99ba858b1e30fb6fe27e82ac456e4db67fd372` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_CHUNK5I.md`) |  |
| `v8/reports/REPORT_TONG_HOP_5A_5G.md` | 6221 | `594c23e0a506001ad90c74be4a147ac90a50c3dde1468540a79f16824d9609ce` | MERGED | `v8/archive/BAO_CAO_CHUNKS.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/REPORT_TONG_HOP_5A_5G.md`) |  |
| `v8/reports/SOAT_5F_R1.md` | 21629 | `fd53f79ed353d7080638383a3eb805fbddfc6ec9b59065974bef66fd13d15bd7` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5F_R1.md`) |  |
| `v8/reports/SOAT_5F_R2.md` | 25405 | `b2ad31f6030d6672b23324b47464fedd614c6d000b86b7ef7e60ba6990cc58b4` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5F_R2.md`) |  |
| `v8/reports/SOAT_5G_R1.md` | 16346 | `6742f554d0d0a292ce1f78e8d0b736d0d0a88f28868e994078be833f7bc58acb` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5G_R1.md`) |  |
| `v8/reports/SOAT_5G_R2.md` | 15991 | `3388b75062ff1224475737f5db2e6a26e0920b879257ae8f8f28f2b4dde2dba4` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5G_R2.md`) |  |
| `v8/reports/SOAT_5G_R3.md` | 15261 | `52143772d2ccf756283cc16443643873f3f77452b55e8ffbf99eed04c0ad850d` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5G_R3.md`) |  |
| `v8/reports/SOAT_5H_R1_GIAODIEN.md` | 18761 | `4bcbc97f95ed0032c40384ca6be1327a05694d371f21a447dd804dc22020624f` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5H_R1_GIAODIEN.md`) |  |
| `v8/reports/SOAT_5H_R1_MAYCHU.md` | 16757 | `db31ce220d023c3b63c7c27e2a451c85b5b0dc2b83db4fd277fcc31f065e5f19` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5H_R1_MAYCHU.md`) |  |
| `v8/reports/SOAT_5H_R2.md` | 23287 | `690b98aa9d2f2de37c7208717730a1314f741b912e0dc0cdef3424158c6484a0` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5H_R2.md`) |  |
| `v8/reports/SOAT_5I_R1_GIAODIEN.md` | 21485 | `df439dc313c320b2cd7313ac941ef381198126e496e82fa1d2ddaf05a2965161` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5I_R1_GIAODIEN.md`) |  |
| `v8/reports/SOAT_5I_R1_MAYCHU.md` | 28927 | `cbdf7a253230e0f13bce624eef0834e2955bdce0f16631e06d8308d99c8d3cb4` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5I_R1_MAYCHU.md`) |  |
| `v8/reports/SOAT_5I_R2_GIAODIEN.md` | 6848 | `fc4d418ee4683a3632efbed9230bb2b17f8e9960ba7b7cf0006bd26b802b45c6` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5I_R2_GIAODIEN.md`) |  |
| `v8/reports/SOAT_5I_R2_MAYCHU.md` | 7473 | `acda97c3c0428dfdcdbbccc73db054e356e263ef266b8b93b5baf07b4a22d371` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_5I_R2_MAYCHU.md`) |  |
| `v8/reports/SOAT_GIAO_DIEN_20_10.md` | 1820 | `ac70589e469d096c72caf6f8fcbc47c42aa04dd1de347199ee0df574f9a09255` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/SOAT_GIAO_DIEN_20_10.md`) |  |
| `v8/reports/THU_PHA_5H.txt` | 5926 | `4a1f668fc4e5787c70ad6ba3ef23a11adf97c1f739c41d3385afbdd06be372c0` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/THU_PHA_5H.txt`) | file .txt nằm trong khung mã, sha256 tính trên phần chữ bên trong khung |
| `v8/reports/THU_PHA_5I.txt` | 3349 | `830767e189d2b3414e5685d98af1f9af340e56927e0f48be3903cc401f9e02e5` | MERGED | `v8/archive/SOAT_VA_THU_PHA.md` (giữa dấu BEGIN FILE và END FILE của `v8/reports/THU_PHA_5I.txt`) | file .txt nằm trong khung mã, sha256 tính trên phần chữ bên trong khung |

Các file mới: `v8/archive/MANIFEST.md` (file này), 6 file gộp trong `v8/archive/`, `v8/CLEANUP_REPORT.md`.

## Chuyển vào archive ngày 02/01/2027

Viết cho 8.1.x, không còn đúng với 8.2.x: `plan/V9_CLAUDE_CLOUD.md`, `plan/V9_CLAUDE_LOCAL_MAC.md`, `HUONG_DAN_TIEP_NHAN_8.1.9.md` (nay ở `archive/`, cùng tên file).
