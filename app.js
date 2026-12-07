const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'todoApplication.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })

    await db.exec(`
      CREATE TABLE IF NOT EXISTS todo (
        id INTEGER,
        todo TEXT,
        priority TEXT,
        status TEXT
      );
    `)

    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

// API 1: Get todos (filters: status, priority, search_q)
app.get('/todos/', async (request, response) => {
  const {status = '', priority = '', search_q = ''} = request.query

  const getTodosQuery = `
    SELECT id, todo, priority, status
    FROM todo
    WHERE todo LIKE ?
      AND status LIKE ?
      AND priority LIKE ?;
  `
  const todos = await db.all(getTodosQuery, [
    `%${search_q}%`,
    `%${status}%`,
    `%${priority}%`,
  ])
  response.send(todos)
})

// API 2: Get one todo
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params

  const getTodoQuery = `
    SELECT id, todo, priority, status
    FROM todo
    WHERE id = ?;
  `
  const todo = await db.get(getTodoQuery, [todoId])
  response.send(todo)
})

// API 3: Add a todo
app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status} = request.body

  const addTodoQuery = `
    INSERT INTO todo (id, todo, priority, status)
    VALUES (?, ?, ?, ?);
  `
  await db.run(addTodoQuery, [id, todo, priority, status])
  response.send('Todo Successfully Added')
})

// API 4: Update a todo
app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const {status, priority, todo} = request.body

  let column
  let value
  let message

  if (status !== undefined) {
    column = 'status'
    value = status
    message = 'Status Updated'
  } else if (priority !== undefined) {
    column = 'priority'
    value = priority
    message = 'Priority Updated'
  } else {
    column = 'todo'
    value = todo
    message = 'Todo Updated'
  }

  const updateTodoQuery = `
    UPDATE todo
    SET ${column} = ?
    WHERE id = ?;
  `
  await db.run(updateTodoQuery, [value, todoId])
  response.send(message)
})

// API 5: Delete a todo
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params

  const deleteTodoQuery = `
    DELETE FROM todo
    WHERE id = ?;
  `
  await db.run(deleteTodoQuery, [todoId])
  response.send('Todo Deleted')
})

module.exports = app
