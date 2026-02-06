import Groq from "groq-sdk";
import readline from 'node:readline/promises';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const expenseDB = [];
const incomeDb = [];

async function callAgent() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const message = [{
        role: 'system',
        content: `You are Finn , you are a personal finance assistant , you tast is to assist user with their
                expenses balances and financial planning ,
                You have accessed to the following tool :
                1. getTotalExpense ({from , to}): string // Get total expense for a time period.
                2. addExpense({name , amount}) : string , number // Add new expense to expense database.
                3. addIncome({name , amount}) : string , number // Add new Income to expense database.
                current datetime : ${new Date().toUTCString()}`,
    }];


    while (true) { //this loop is for user prompt loop
        const question = await rl.question("USER: ");
        if (question === 'bye') {
            break;
        }

        message.push({

            role: 'user',
            content: question,

        });

        while (true) {  //this loop is for agent
            const completion = await groq.chat.completions.create({
                messages: message,
                model: 'llama-3.3-70b-versatile',
                tools: [
                    {
                        type: 'function',
                        function: {
                            name: 'getTotalExpense',
                            description: `Get total expense from date to date.`,
                            parameters: {
                                type: 'object',
                                properties: {
                                    from: {
                                        type: 'string',
                                        description: 'From date to get the expense.'
                                    },
                                    to: {
                                        type: 'string',
                                        description: 'To date to get the expense',
                                    }
                                }
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'addExpense',
                            description: `Add new expense entry to expense database`,
                            parameters: {
                                type: 'object',
                                properties: {
                                    name: {
                                        type: 'string',
                                        description: 'Name of the expense . e.g. , Bought an Iphone'
                                    },
                                    amount: {
                                        type: 'number',
                                        description: 'Amount of the expense',
                                    }
                                }
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'addIncome',
                            description: `Add new income entry to expense database`,
                            parameters: {
                                type: 'object',
                                properties: {
                                    name: {
                                        type: 'string',
                                        description: 'Name of the income . e.g. , Got salary'
                                    },
                                    amount: {
                                        type: 'number',
                                        description: 'Amount of the income',
                                    }
                                }
                            }
                        }
                    }
                ]
            });

            message.push(completion.choices[0].message); //saving the assistance decision ,Without this, the model will forget it already asked for a tool  


            const toolCalls = completion.choices[0].message.tool_calls;
            if (!toolCalls) {
                console.log(`Assistant : ${completion.choices[0].message.content}`);
                break;
            }

            for (const tool of toolCalls) {
                const functionName = tool.function.name;
                const functionArguments = tool.function.arguments;

                let result = "";

                if (functionName === 'getTotalExpense') {
                    result = getTotalExpense(JSON.parse(functionArguments));  //changing it to object
                } else if (functionName === 'addExpense') {
                    result = addExpense(JSON.parse(functionArguments));  //changing it to object
                }
                else if (functionName === 'addIncome') {
                    result = addIncome(JSON.parse(functionArguments));  //changing it to object
                }
                else if (functionName === 'getMoneyBalance') {
                    result = getMoneyBalance(JSON.parse(functionArguments));  //changing it to object
                }

                message.push({    // here we passed the result of tool
                    role: 'tool',
                    content: result,
                    tool_call_id: tool.id,
                })
            }
        }
    }
    rl.close();

}
callAgent();


/**
 * Get total expense
 */

function getTotalExpense({ from, to }) {
    console.log("get total expense...")
    const total = expenseDB.reduce((acc, item) => {
        return acc + item.amount;
    }, 0);

    return `You have spent ${total} INR from ${from} to ${to}`;
}

function addExpense({ name, amount }) {
    console.log(`Adding ${amount} to expense db for ${name}`);
    expenseDB.push({
        name,
        amount: Number(amount),
        date: new Date()
    })
    return 'Added to the Database';
}

function addIncome({ name, amount }) {
    console.log(`Adding income of ${amount} to income db for ${name}`);
    incomeDb.push({
        name,
        amount: Number(amount),
        date: new Date()
    })
    return 'Added to the Income Database';
}

function getMoneyBalance() {
    const totalIncome = incomeDb.reduce((acc, item) => (acc + item.amount, 0));
    const totalExpense = expenseDB.reduce((acc, item) => (acc + item.amount, 0));

    return `${totalIncome - totalExpense} INR`;
}

