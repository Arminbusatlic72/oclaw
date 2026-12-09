'use client'

import dynamic from 'next/dynamic'

const VisualEditing = dynamic(() =>
  import('next-sanity/visual-editing').then(({VisualEditing}) => VisualEditing),
)
const DraftModeToast = dynamic(() => import('./DraftModeToast'))

export default function DraftVisualEditing() {
  return (
    <>
      <DraftModeToast />
      <VisualEditing />
    </>
  )
}
