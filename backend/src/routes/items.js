import { Router } from 'express'

const router = Router()

router.get('/', (req, res) => {
  res.json(items)
})

router.post('/', (req, res) => {
  const name = req.body?.name?.trim()
  if (!name) {
    return res.status(400).json({ error: 'name is required' })
  }
  const item = { id: nextId++, name }
  items.push(item)
  res.status(201).json(item)
})

export default router
