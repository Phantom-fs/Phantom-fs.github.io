---
id: data-efficient-neuroimaging
slug: data-efficient-neuroimaging
title: 'Data-efficient neuroimaging classification via Wasserstein Autoencoder-based augmentation and hybrid deep learning'
authors:
  - name: Priya Mathur
    equalContribution: true
  - name: Amit Kumar Gupta
    equalContribution: true
  - name: Farhan Sheth
    isSelf: true
    equalContribution: true
year: 2026
catalogDate: '2026-01-01'
status: published
type: journal
venueAbbreviation: Discover Computing
venue: Discover Computing
primaryCategory: Healthcare & Clinical AI
hashtags:
  [medical-imaging, data-augmentation, hybrid-deep-learning, neuroimaging]
tldr: A WAE-augmented brain-MRI dataset is evaluated with hybrid and ensemble models, with CVMR-ViT reaching approximately 97% accuracy in the final setting.
doi: 10.1007/s10791-026-10355-y
scholarPublicationId: ZeKCtQQAAAAJ:IWHjjKOFINEC
links:
  paper: https://doi.org/10.1007/s10791-026-10355-y
openAccess: false
artifactAvailable: false
homeFeatured: false
detailPage: false
displayOrder: 18
figure:
  src: '/images/publications/data-efficient-neuroimaging.webp'
  width: 1386
  height: 1711
  alt: 'Neuroimaging classification architecture comparing original, augmented and Wasserstein-autoencoder-augmented datasets across CNN, ensemble and hybrid models.'
  caption: 'Brain MRI augmentation and classification workflow'
  label: 'Figure 2'
  page: 9
---

Accurate detection of brain tumors from MRI images remains a critical challenge due to data imbalance and tumor variability. This research evaluates advanced hybrid and ensemble deep-learning models for binary brain-tumor classification. A publicly available dataset containing 253 images was expanded to 3,720 images using traditional augmentation and to 5,168 images through Wasserstein Autoencoder-based synthetic generation. The study introduces hybrid architectures including RSN50-ViTB and ensemble models including CVMR-ViT, integrating CNN, VGG, MobileNet, ResNet, and Vision Transformer architectures. Models were evaluated across original, simple-augmentation, combined, and WAE-augmentation datasets. CVMR-ViT achieved 95.0% accuracy on the original dataset, 95.92% with simple augmentation, 97.30% on the combined dataset, and approximately 97.0% with WAE-generated samples, alongside the reported precision, recall, and F1 measures.

<!-- 2026/8/3 -->
